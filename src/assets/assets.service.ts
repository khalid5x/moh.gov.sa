import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Asset } from './asset.entity';

@Injectable()
export class AssetsService {
  constructor(
    @InjectRepository(Asset)
    private assetRepo: Repository<Asset>,
  ) {}

  findAllByFacility(facilityId: number): Promise<Asset[]> {
    return this.assetRepo.find({
      where: { facilityId },
      relations: ['department'],
      order: { name: 'ASC' },
    });
  }

  findOne(id: number): Promise<Asset> {
    return this.assetRepo.findOne({ where: { id }, relations: ['department', 'facility'] });
  }

  async create(data: Partial<Asset>): Promise<Asset> {
    const asset = this.assetRepo.create(data);
    return this.assetRepo.save(asset);
  }

  async update(id: number, data: Partial<Asset>): Promise<Asset> {
    await this.assetRepo.update(id, data);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.assetRepo.delete(id);
  }
}
