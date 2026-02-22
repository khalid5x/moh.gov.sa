import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Facility } from '../tenants/facility.entity';
import { User } from '../users/user.entity';
import { Department } from '../departments/department.entity';
import { Asset } from '../assets/asset.entity';
import { Ticket } from '../tickets/ticket.entity';
import { TicketLog } from '../tickets/ticket-log.entity';
import { TicketComment } from '../tickets/ticket-comment.entity';

export const databaseConfig: TypeOrmModuleOptions = {
  type: 'better-sqlite3',
  database: 'hcm-tickets.db',
  entities: [Facility, User, Department, Asset, Ticket, TicketLog, TicketComment],
  synchronize: true,
};
