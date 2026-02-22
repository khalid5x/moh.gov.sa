import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, BeforeInsert, BeforeUpdate, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Facility } from '../tenants/facility.entity';
import { Department } from '../departments/department.entity';
import { Role } from '../common/constants/roles.enum';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  fullName: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string;

  @Column({ type: 'varchar', default: Role.EMPLOYEE })
  role: Role;

  @Column()
  facilityId: number;

  @Column({ nullable: true })
  departmentId: number;

  @Column({ default: true })
  isActive: boolean;

  @ManyToOne(() => Facility, (facility) => facility.users)
  facility: Facility;

  @ManyToOne(() => Department, (dept) => dept.users, { nullable: true })
  department: Department;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  private tempPassword: string;

  @BeforeInsert()
  @BeforeUpdate()
  async hashPassword() {
    if (this.password && this.password !== this.tempPassword) {
      const isHashed = this.password.startsWith('$2b$') || this.password.startsWith('$2a$');
      if (!isHashed) {
        this.password = await bcrypt.hash(this.password, 10);
      }
    }
  }

  async validatePassword(plainPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, this.password);
  }
}
