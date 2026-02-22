import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from './department.entity';

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department)
    private deptRepo: Repository<Department>,
  ) {}

  findAllByFacility(facilityId: number): Promise<Department[]> {
    return this.deptRepo.find({ where: { facilityId }, order: { name: 'ASC' } });
  }

  findOne(id: number): Promise<Department> {
    return this.deptRepo.findOne({ where: { id }, relations: ['facility'] });
  }

  async create(data: Partial<Department>): Promise<Department> {
    const dept = this.deptRepo.create(data);
    return this.deptRepo.save(dept);
  }

  async update(id: number, data: Partial<Department>): Promise<Department> {
    await this.deptRepo.update(id, data);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.deptRepo.delete(id);
  }
}
