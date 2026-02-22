import { Controller, Get, Render, Req } from '@nestjs/common';
import { Request } from 'express';
import { TicketsService } from '../tickets/tickets.service';
import { Role } from '../common/constants/roles.enum';

@Controller('dashboard')
export class DashboardController {
  constructor(private ticketsService: TicketsService) {}

  @Get()
  @Render('dashboard/index')
  async index(@Req() req: Request) {
    const user = req.user as any;
    const facilityId = user.role === Role.GENERAL_MANAGER ? undefined : user.facilityId;
    const stats = await this.ticketsService.getStats(facilityId);

    // Get recent tickets
    const filters: any = { page: 1, limit: 10 };
    if (user.role === Role.EMPLOYEE) {
      filters.creatorId = user.id;
      filters.facilityId = user.facilityId;
    } else if (user.role === Role.TECHNICIAN) {
      filters.facilityId = user.facilityId;
    } else if (user.role === Role.IT_MANAGER) {
      filters.facilityId = user.facilityId;
    }

    const { tickets } = await this.ticketsService.findAll(filters);
    const chartData = await this.ticketsService.getChartData(facilityId);

    return { title: 'Dashboard', stats, recentTickets: tickets, chartData };
  }
}
