import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Facility } from '../tenants/facility.entity';
import { Department } from '../departments/department.entity';
import { Asset } from '../assets/asset.entity';
import { User } from '../users/user.entity';
import { TicketLog } from './ticket-log.entity';
import { TicketComment } from './ticket-comment.entity';
import { TicketStatus } from '../common/constants/ticket-status.enum';
import { Priority } from '../common/constants/priority.enum';

@Entity('tickets')
export class Ticket {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', default: Priority.MEDIUM })
  priority: Priority;

  @Column({ type: 'varchar', default: TicketStatus.OPEN })
  status: TicketStatus;

  @Column({ nullable: true })
  imagePath: string;

  @Column()
  facilityId: number;

  @Column({ nullable: true })
  departmentId: number;

  @Column({ nullable: true })
  assetId: number;

  @Column()
  creatorId: number;

  @Column({ nullable: true })
  assigneeId: number;

  @Column({ nullable: true })
  slaDeadline: Date;

  @Column({ nullable: true })
  resolvedAt: Date;

  @ManyToOne(() => Facility, (facility) => facility.tickets)
  facility: Facility;

  @ManyToOne(() => Department, (dept) => dept.tickets, { nullable: true })
  department: Department;

  @ManyToOne(() => Asset, (asset) => asset.tickets, { nullable: true })
  asset: Asset;

  @ManyToOne(() => User)
  creator: User;

  @ManyToOne(() => User, { nullable: true })
  assignee: User;

  @OneToMany(() => TicketLog, (log) => log.ticket)
  logs: TicketLog[];

  @OneToMany(() => TicketComment, (comment) => comment.ticket)
  comments: TicketComment[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
