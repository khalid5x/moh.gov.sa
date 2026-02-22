import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Facility } from '../tenants/facility.entity';
import { User } from '../users/user.entity';
import { Asset } from '../assets/asset.entity';
import { Ticket } from '../tickets/ticket.entity';

@Entity('departments')
export class Department {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  facilityId: number;

  @ManyToOne(() => Facility, (facility) => facility.departments)
  facility: Facility;

  @OneToMany(() => User, (user) => user.department)
  users: User[];

  @OneToMany(() => Asset, (asset) => asset.department)
  assets: Asset[];

  @OneToMany(() => Ticket, (ticket) => ticket.department)
  tickets: Ticket[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
