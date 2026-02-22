import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { TicketsModule } from '../tickets/tickets.module';
import { DepartmentsModule } from '../departments/departments.module';

@Module({
  imports: [TicketsModule, DepartmentsModule],
  controllers: [ReportsController],
})
export class ReportsModule {}
