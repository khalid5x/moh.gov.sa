import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { Ticket } from './ticket.entity';
import { User } from '../users/user.entity';

@Entity('ticket_logs')
export class TicketLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  ticketId: number;

  @Column()
  action: string;

  @Column({ type: 'text', nullable: true })
  details: string;

  @Column({ nullable: true })
  performedById: number;

  @ManyToOne(() => Ticket, (ticket) => ticket.logs)
  ticket: Ticket;

  @ManyToOne(() => User, { nullable: true })
  performedBy: User;

  @CreateDateColumn()
  createdAt: Date;
}
