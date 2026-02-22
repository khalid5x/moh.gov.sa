import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { User } from '../users/user.entity';
import { Department } from '../departments/department.entity';
import { Asset } from '../assets/asset.entity';
import { Ticket } from '../tickets/ticket.entity';

@Entity('facilities')
export class Facility {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  address: string;

  @Column({ default: true })
  isActive: boolean;

  @OneToMany(() => User, (user) => user.facility)
  users: User[];

  @OneToMany(() => Department, (dept) => dept.facility)
  departments: Department[];

  @OneToMany(() => Asset, (asset) => asset.facility)
  assets: Asset[];

  @OneToMany(() => Ticket, (ticket) => ticket.facility)
  tickets: Ticket[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
