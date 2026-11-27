import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { UpdateMedicineDto } from './dto/update-medicine.dto';
import { MedicineEntity } from './entities/medicine.entity';

@Injectable()
export class MedicinesService {
  constructor(
    @InjectRepository(MedicineEntity)
    private readonly medicineRepo: Repository<MedicineEntity>,
  ) {}

  async create(dto: CreateMedicineDto): Promise<MedicineEntity> {
    const medicine = this.medicineRepo.create(dto);
    return this.medicineRepo.save(medicine);
  }

  async findAll(query: PaginationQueryDto) {
    const { page, limit, search, sortBy, order } = query;

    const where: FindOptionsWhere<MedicineEntity> = {};
    if (search) {
      // екранування спецсимволів LIKE, щоб "%" і "_" шукались буквально
      const escaped = search.replace(/[\\%_]/g, '\\$&');
      where.title = ILike(`%${escaped}%`);
    }

    const [data, total] = await this.medicineRepo.findAndCount({
      where,
      order: { [sortBy]: order },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string): Promise<MedicineEntity> {
    const medicine = await this.medicineRepo.findOneBy({ id });
    if (!medicine) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    return medicine;
  }

  async update(id: string, dto: UpdateMedicineDto): Promise<MedicineEntity> {
    const medicine = await this.findOne(id);
    Object.assign(medicine, dto);
    return this.medicineRepo.save(medicine);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.medicineRepo.softDelete(id);
  }

  async restore(id: string): Promise<{ message: string }> {
    // видалені записи не видно у звичайних запитах — шукаємо з withDeleted
    const deleted = await this.medicineRepo.findOne({
      where: { id },
      withDeleted: true,
    });
    if (!deleted) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    await this.medicineRepo.restore(id);
    return { message: 'Сутність успішно відновлена' };
  }
}
