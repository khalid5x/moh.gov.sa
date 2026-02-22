import { Controller, Get, Query, Render, Req } from '@nestjs/common';
import { Request } from 'express';
import { TicketsService } from '../tickets/tickets.service';
import { DepartmentsService } from '../departments/departments.service';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/constants/roles.enum';
import { TicketStatus } from '../common/constants/ticket-status.enum';
import { Priority } from '../common/constants/priority.enum';

@Controller('reports')
@Roles(Role.IT_MANAGER, Role.GENERAL_MANAGER)
export class ReportsController {
  constructor(
    private ticketsService: TicketsService,
    private departmentsService: DepartmentsService,
  ) {}

  @Get()
  @Render('reports/index')
  async index(@Req() req: Request, @Query() query: any) {
    const user = req.user as any;
    const facilityId = user.role === Role.GENERAL_MANAGER ? undefined : user.facilityId;

    const reportData = await this.ticketsService.getReportData({
      facilityId,
      departmentId: query.departmentId ? Number(query.departmentId) : undefined,
      priority: query.priority,
      status: query.status,
      dateFrom: query.dateFrom,
      dateTo: query.dateTo,
    });

    const departments = await this.departmentsService.findAllByFacility(user.facilityId);

    return {
      title: 'Reports',
      reportData,
      departments,
      filters: query,
      statuses: Object.values(TicketStatus),
      priorities: Object.values(Priority),
    };
  }
}
