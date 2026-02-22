import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Facility } from '../tenants/facility.entity';
import { Department } from '../departments/department.entity';
import { Ticket } from '../tickets/ticket.entity';

@Entity('assets')
export class Asset {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  assetTag: string;

  @Column({ nullable: true })
  location: string;

  @Column()
  facilityId: number;

  @Column({ nullable: true })
  departmentId: number;

  @ManyToOne(() => Facility, (facility) => facility.assets)
  facility: Facility;

  @ManyToOne(() => Department, (dept) => dept.assets, { nullable: true })
  department: Department;

  @OneToMany(() => Ticket, (ticket) => ticket.asset)
  tickets: Ticket[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
