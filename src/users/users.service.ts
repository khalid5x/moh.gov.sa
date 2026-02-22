import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
  ) {}

  findByEmail(email: string): Promise<User> {
    return this.userRepo.findOne({ where: { email }, relations: ['facility', 'department'] });
  }

  findById(id: number): Promise<User> {
    return this.userRepo.findOne({ where: { id }, relations: ['facility', 'department'] });
  }

  findAllByFacility(facilityId: number): Promise<User[]> {
    return this.userRepo.find({
      where: { facilityId },
      relations: ['department'],
      order: { fullName: 'ASC' },
    });
  }

  findAll(): Promise<User[]> {
    return this.userRepo.find({
      relations: ['facility', 'department'],
      order: { fullName: 'ASC' },
    });
  }

  findTechniciansByFacility(facilityId: number): Promise<User[]> {
    return this.userRepo.find({
      where: { facilityId, role: 'TECHNICIAN' as any },
      order: { fullName: 'ASC' },
    });
  }

  async create(data: Partial<User>): Promise<User> {
    const user = this.userRepo.create(data);
    return this.userRepo.save(user);
  }

  async update(id: number, data: Partial<User>): Promise<User> {
    const user = await this.findById(id);
    Object.assign(user, data);
    return this.userRepo.save(user);
  }

  async remove(id: number): Promise<void> {
    await this.userRepo.delete(id);
  }
}
