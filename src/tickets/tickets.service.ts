import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Ticket } from './ticket.entity';
import { TicketLog } from './ticket-log.entity';
import { TicketComment } from './ticket-comment.entity';
import { TicketStatus } from '../common/constants/ticket-status.enum';
import { Priority } from '../common/constants/priority.enum';
import { Role } from '../common/constants/roles.enum';
import { SLA_HOURS } from '../common/constants/sla.config';

const TRANSITIONS: Record<TicketStatus, { next: TicketStatus[]; roles: Role[] }> = {
  [TicketStatus.OPEN]: { next: [TicketStatus.ASSIGNED, TicketStatus.CLOSED], roles: [Role.IT_MANAGER, Role.GENERAL_MANAGER] },
  [TicketStatus.ASSIGNED]: { next: [TicketStatus.ACCEPTED, TicketStatus.REJECTED], roles: [Role.TECHNICIAN] },
  [TicketStatus.ACCEPTED]: { next: [TicketStatus.IN_PROGRESS], roles: [Role.TECHNICIAN] },
  [TicketStatus.IN_PROGRESS]: { next: [TicketStatus.COMPLETED], roles: [Role.TECHNICIAN] },
  [TicketStatus.COMPLETED]: { next: [TicketStatus.CLOSED], roles: [Role.IT_MANAGER, Role.GENERAL_MANAGER] },
  [TicketStatus.REJECTED]: { next: [TicketStatus.ASSIGNED, TicketStatus.CLOSED], roles: [Role.IT_MANAGER, Role.GENERAL_MANAGER] },
  [TicketStatus.CLOSED]: { next: [], roles: [] },
};

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private ticketRepo: Repository<Ticket>,
    @InjectRepository(TicketLog)
    private logRepo: Repository<TicketLog>,
    @InjectRepository(TicketComment)
    private commentRepo: Repository<TicketComment>,
  ) {}

  async create(data: Partial<Ticket>, userId: number): Promise<Ticket> {
    const slaHours = SLA_HOURS[data.priority || Priority.MEDIUM];
    const slaDeadline = new Date();
    slaDeadline.setHours(slaDeadline.getHours() + slaHours);

    const ticket = this.ticketRepo.create({
      ...data,
      creatorId: userId,
      status: TicketStatus.OPEN,
      slaDeadline,
    });
    const saved = await this.ticketRepo.save(ticket);

    await this.logRepo.save(this.logRepo.create({
      ticketId: saved.id,
      action: 'CREATED',
      details: `Ticket created with priority ${data.priority}`,
      performedById: userId,
    }));

    return saved;
  }

  async findAll(filters: {
    facilityId?: number;
    status?: TicketStatus;
    priority?: Priority;
    departmentId?: number;
    creatorId?: number;
    assigneeId?: number;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ tickets: Ticket[]; total: number }> {
    const qb = this.ticketRepo.createQueryBuilder('ticket')
      .leftJoinAndSelect('ticket.creator', 'creator')
      .leftJoinAndSelect('ticket.assignee', 'assignee')
      .leftJoinAndSelect('ticket.department', 'department')
      .leftJoinAndSelect('ticket.asset', 'asset')
      .orderBy('ticket.createdAt', 'DESC');

    if (filters.facilityId) qb.andWhere('ticket.facilityId = :facilityId', { facilityId: filters.facilityId });
    if (filters.status) qb.andWhere('ticket.status = :status', { status: filters.status });
    if (filters.priority) qb.andWhere('ticket.priority = :priority', { priority: filters.priority });
    if (filters.departmentId) qb.andWhere('ticket.departmentId = :departmentId', { departmentId: filters.departmentId });
    if (filters.creatorId) qb.andWhere('ticket.creatorId = :creatorId', { creatorId: filters.creatorId });
    if (filters.assigneeId) qb.andWhere('ticket.assigneeId = :assigneeId', { assigneeId: filters.assigneeId });
    if (filters.search) qb.andWhere('(ticket.title LIKE :search OR ticket.description LIKE :search)', { search: `%${filters.search}%` });

    const page = filters.page || 1;
    const limit = filters.limit || 20;
    qb.skip((page - 1) * limit).take(limit);

    const [tickets, total] = await qb.getManyAndCount();
    return { tickets, total };
  }

  async findOne(id: number): Promise<Ticket> {
    return this.ticketRepo.findOne({
      where: { id },
      relations: ['creator', 'assignee', 'department', 'asset', 'facility', 'logs', 'logs.performedBy', 'comments', 'comments.author'],
    });
  }

  async transition(id: number, newStatus: TicketStatus, userId: number, userRole: Role, assigneeId?: number): Promise<Ticket> {
    const ticket = await this.findOne(id);
    if (!ticket) throw new BadRequestException('Ticket not found');

    const allowed = TRANSITIONS[ticket.status];
    if (!allowed.next.includes(newStatus)) {
      throw new BadRequestException(`Cannot transition from ${ticket.status} to ${newStatus}`);
    }
    if (!allowed.roles.includes(userRole)) {
      throw new ForbiddenException('You do not have permission to perform this action');
    }

    // Technician can only act on tickets assigned to them
    if (userRole === Role.TECHNICIAN && ticket.assigneeId && ticket.assigneeId !== userId) {
      throw new ForbiddenException('You can only update tickets assigned to you');
    }

    ticket.status = newStatus;

    if (newStatus === TicketStatus.ASSIGNED && assigneeId) {
      ticket.assigneeId = assigneeId;
    }

    if (newStatus === TicketStatus.COMPLETED) {
      ticket.resolvedAt = new Date();
    }

    const saved = await this.ticketRepo.save(ticket);

    await this.logRepo.save(this.logRepo.create({
      ticketId: id,
      action: `STATUS_CHANGE`,
      details: `Status changed from ${allowed ? ticket.status : '?'} to ${newStatus}${assigneeId ? ` (assigned to user #${assigneeId})` : ''}`,
      performedById: userId,
    }));

    return saved;
  }

  getAvailableTransitions(ticket: Ticket, userRole: Role, userId: number): TicketStatus[] {
    const allowed = TRANSITIONS[ticket.status];
    if (!allowed.roles.includes(userRole)) return [];
    if (userRole === Role.TECHNICIAN && ticket.assigneeId && ticket.assigneeId !== userId) return [];
    return allowed.next;
  }

  // Dashboard queries
  async getStats(facilityId?: number): Promise<any> {
    const where = facilityId ? { facilityId } : {};
    const allTickets = await this.ticketRepo.find({ where });

    const open = allTickets.filter(t => t.status === TicketStatus.OPEN).length;
    const critical = allTickets.filter(t => t.priority === Priority.CRITICAL && t.status !== TicketStatus.CLOSED).length;
    const resolved = allTickets.filter(t => t.resolvedAt);
    const avgResolution = resolved.length > 0
      ? resolved.reduce((sum, t) => sum + (t.resolvedAt.getTime() - t.createdAt.getTime()), 0) / resolved.length / (1000 * 60 * 60)
      : 0;

    const withSla = allTickets.filter(t => t.slaDeadline);
    const slaCompliant = withSla.filter(t => {
      if (t.resolvedAt) return t.resolvedAt <= t.slaDeadline;
      if (t.status === TicketStatus.CLOSED || t.status === TicketStatus.COMPLETED) return true;
      return new Date() <= t.slaDeadline;
    }).length;
    const slaCompliance = withSla.length > 0 ? Math.round((slaCompliant / withSla.length) * 100) : 100;

    // Weekly trends
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    const thisWeekTickets = allTickets.filter(t => t.createdAt >= sevenDaysAgo);
    const lastWeekTickets = allTickets.filter(t => t.createdAt >= fourteenDaysAgo && t.createdAt < sevenDaysAgo);
    const totalTrend = thisWeekTickets.length - lastWeekTickets.length;

    const thisWeekOpen = allTickets.filter(t => t.status === TicketStatus.OPEN && t.createdAt >= sevenDaysAgo).length;
    const lastWeekOpen = allTickets.filter(t => t.status === TicketStatus.OPEN && t.createdAt >= fourteenDaysAgo && t.createdAt < sevenDaysAgo).length;
    const openTrend = thisWeekOpen - lastWeekOpen;

    const thisWeekCritical = allTickets.filter(t => t.priority === Priority.CRITICAL && t.status !== TicketStatus.CLOSED && t.createdAt >= sevenDaysAgo).length;
    const lastWeekCritical = allTickets.filter(t => t.priority === Priority.CRITICAL && t.status !== TicketStatus.CLOSED && t.createdAt >= fourteenDaysAgo && t.createdAt < sevenDaysAgo).length;
    const criticalTrend = thisWeekCritical - lastWeekCritical;

    return {
      total: allTickets.length,
      open,
      critical,
      avgResolutionHours: Math.round(avgResolution * 10) / 10,
      slaCompliance,
      totalTrend,
      openTrend,
      criticalTrend,
    };
  }

  async getChartData(facilityId?: number): Promise<{
    dailyTrend: { date: string; count: number }[];
    byStatus: Record<string, number>;
    byPriority: Record<string, number>;
  }> {
    const where: any = {};
    if (facilityId) where.facilityId = facilityId;
    const allTickets = await this.ticketRepo.find({ where });

    // Daily trend - last 7 days
    const dailyTrend: { date: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const count = allTickets.filter(t =>
        t.createdAt.toISOString().split('T')[0] === dateStr
      ).length;
      dailyTrend.push({ date: dateStr, count });
    }

    // Status distribution
    const byStatus: Record<string, number> = {};
    const byPriority: Record<string, number> = {};
    for (const t of allTickets) {
      byStatus[t.status] = (byStatus[t.status] || 0) + 1;
      byPriority[t.priority] = (byPriority[t.priority] || 0) + 1;
    }

    return { dailyTrend, byStatus, byPriority };
  }

  async addComment(ticketId: number, content: string, authorId: number): Promise<TicketComment> {
    const comment = this.commentRepo.create({ ticketId, content, authorId });
    return this.commentRepo.save(comment);
  }

  async getReportData(filters: {
    facilityId?: number;
    departmentId?: number;
    priority?: Priority;
    status?: TicketStatus;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<any> {
    const qb = this.ticketRepo.createQueryBuilder('ticket')
      .leftJoinAndSelect('ticket.department', 'department');

    if (filters.facilityId) qb.andWhere('ticket.facilityId = :facilityId', { facilityId: filters.facilityId });
    if (filters.departmentId) qb.andWhere('ticket.departmentId = :departmentId', { departmentId: filters.departmentId });
    if (filters.priority) qb.andWhere('ticket.priority = :priority', { priority: filters.priority });
    if (filters.status) qb.andWhere('ticket.status = :status', { status: filters.status });
    if (filters.dateFrom) qb.andWhere('ticket.createdAt >= :dateFrom', { dateFrom: filters.dateFrom });
    if (filters.dateTo) qb.andWhere('ticket.createdAt <= :dateTo', { dateTo: filters.dateTo + ' 23:59:59' });

    const tickets = await qb.getMany();

    // Group by department
    const byDept: Record<string, number> = {};
    const byStatus: Record<string, number> = {};
    const byPriority: Record<string, number> = {};
    const resolutionByDept: Record<string, { total: number; count: number }> = {};

    for (const t of tickets) {
      const deptName = t.department?.name || 'Unassigned';
      byDept[deptName] = (byDept[deptName] || 0) + 1;
      byStatus[t.status] = (byStatus[t.status] || 0) + 1;
      byPriority[t.priority] = (byPriority[t.priority] || 0) + 1;

      if (t.resolvedAt) {
        if (!resolutionByDept[deptName]) resolutionByDept[deptName] = { total: 0, count: 0 };
        resolutionByDept[deptName].total += (t.resolvedAt.getTime() - t.createdAt.getTime()) / (1000 * 60 * 60);
        resolutionByDept[deptName].count += 1;
      }
    }

    const avgResolutionByDept: Record<string, number> = {};
    for (const [dept, data] of Object.entries(resolutionByDept)) {
      avgResolutionByDept[dept] = Math.round((data.total / data.count) * 10) / 10;
    }

    return { total: tickets.length, byDept, byStatus, byPriority, avgResolutionByDept };
  }
}
