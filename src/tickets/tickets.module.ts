import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ticket } from './ticket.entity';
import { TicketLog } from './ticket-log.entity';
import { TicketComment } from './ticket-comment.entity';
import { TicketsService } from './tickets.service';
import { TicketsController } from './tickets.controller';
import { DepartmentsModule } from '../departments/departments.module';
import { AssetsModule } from '../assets/assets.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Ticket, TicketLog, TicketComment]),
    DepartmentsModule,
    AssetsModule,
    UsersModule,
  ],
  controllers: [TicketsController],
  providers: [TicketsService],
  exports: [TicketsService],
})
export class TicketsModule {}
