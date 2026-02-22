import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Facility } from './facility.entity';

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(Facility)
    private facilityRepo: Repository<Facility>,
  ) {}

  findAll(): Promise<Facility[]> {
    return this.facilityRepo.find({ order: { name: 'ASC' } });
  }

  findOne(id: number): Promise<Facility> {
    return this.facilityRepo.findOne({ where: { id } });
  }

  async create(data: Partial<Facility>): Promise<Facility> {
    const facility = this.facilityRepo.create(data);
    return this.facilityRepo.save(facility);
  }

  async update(id: number, data: Partial<Facility>): Promise<Facility> {
    await this.facilityRepo.update(id, data);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.facilityRepo.delete(id);
  }
}
