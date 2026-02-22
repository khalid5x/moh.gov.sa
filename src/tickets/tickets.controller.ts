import { Controller, Get, Post, Body, Param, Query, Render, Res, Req, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response, Request } from 'express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { TicketsService } from './tickets.service';
import { DepartmentsService } from '../departments/departments.service';
import { AssetsService } from '../assets/assets.service';
import { UsersService } from '../users/users.service';
import { TicketStatus } from '../common/constants/ticket-status.enum';
import { Priority } from '../common/constants/priority.enum';
import { Role } from '../common/constants/roles.enum';

@Controller('tickets')
export class TicketsController {
  constructor(
    private ticketsService: TicketsService,
    private departmentsService: DepartmentsService,
    private assetsService: AssetsService,
    private usersService: UsersService,
  ) {}

  @Get()
  @Render('tickets/index')
  async index(@Req() req: Request, @Query() query: any) {
    const user = req.user as any;
    const filters: any = { page: Number(query.page) || 1 };

    if (query.status) filters.status = query.status;
    if (query.priority) filters.priority = query.priority;
    if (query.departmentId) filters.departmentId = Number(query.departmentId);
    if (query.search) filters.search = query.search;

    // Role-based visibility
    if (user.role === Role.EMPLOYEE) {
      filters.creatorId = user.id;
      filters.facilityId = user.facilityId;
    } else if (user.role === Role.TECHNICIAN) {
      // Technician sees own + assigned tickets
      filters.facilityId = user.facilityId;
    } else if (user.role === Role.IT_MANAGER) {
      filters.facilityId = user.facilityId;
    }
    // GENERAL_MANAGER sees all (no facility filter)

    const { tickets, total } = await this.ticketsService.findAll(filters);
    const departments = await this.departmentsService.findAllByFacility(user.facilityId);

    return {
      title: 'Tickets',
      tickets,
      total,
      page: filters.page,
      totalPages: Math.ceil(total / 20),
      filters: query,
      departments,
      statuses: Object.values(TicketStatus),
      priorities: Object.values(Priority),
    };
  }

  @Get('create')
  @Render('tickets/create')
  async createForm(@Req() req: Request) {
    const user = req.user as any;
    const departments = await this.departmentsService.findAllByFacility(user.facilityId);
    const assets = await this.assetsService.findAllByFacility(user.facilityId);
    return {
      title: 'Create Ticket',
      departments,
      assets,
      priorities: Object.values(Priority),
    };
  }

  @Post()
  @UseInterceptors(FileInterceptor('image', {
    storage: diskStorage({
      destination: './public/uploads',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + extname(file.originalname));
      },
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
  }))
  async create(
    @Body() body: any,
    @UploadedFile() file: any,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const user = req.user as any;
    await this.ticketsService.create({
      title: body.title,
      description: body.description,
      priority: body.priority || Priority.MEDIUM,
      facilityId: user.facilityId,
      departmentId: body.departmentId ? Number(body.departmentId) : null,
      assetId: body.assetId ? Number(body.assetId) : null,
      imagePath: file ? `/uploads/${file.filename}` : null,
    }, user.id);

    (req.session as any).flash = { success: 'Ticket created successfully' };
    res.redirect('/tickets');
  }

  @Get(':id')
  @Render('tickets/show')
  async show(@Param('id') id: number, @Req() req: Request) {
    const user = req.user as any;
    const ticket = await this.ticketsService.findOne(id);
    const transitions = this.ticketsService.getAvailableTransitions(ticket, user.role, user.id);
    const technicians = user.role === Role.IT_MANAGER
      ? await this.usersService.findTechniciansByFacility(user.facilityId)
      : [];

    // Sort logs by date
    if (ticket.logs) {
      ticket.logs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return {
      title: `Ticket #${ticket.id}`,
      ticket,
      transitions,
      technicians,
      TicketStatus,
    };
  }

  @Post(':id/transition')
  async transition(
    @Param('id') id: number,
    @Body() body: any,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const user = req.user as any;
    await this.ticketsService.transition(
      id,
      body.status as TicketStatus,
      user.id,
      user.role,
      body.assigneeId ? Number(body.assigneeId) : undefined,
    );
    (req.session as any).flash = { success: 'Ticket updated successfully' };
    res.redirect(`/tickets/${id}`);
  }

  @Post(':id/comments')
  async addComment(
    @Param('id') id: number,
    @Body() body: any,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const user = req.user as any;
    if (body.content && body.content.trim()) {
      await this.ticketsService.addComment(id, body.content.trim(), user.id);
      (req.session as any).flash = { success: 'Comment added' };
    }
    res.redirect(`/tickets/${id}`);
  }
}
