import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FindOperator } from 'typeorm';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { PaginationQueryDto, SortField, SortOrder } from './dto/pagination-query.dto';
import { MedicineEntity } from './entities/medicine.entity';
import { MedicinesService } from './medicines.service';

const query = (o: Partial<PaginationQueryDto> = {}) =>
  ({ page: 1, limit: 10, sortBy: SortField.CreatedAt, order: SortOrder.Desc, ...o }) as PaginationQueryDto;

describe('MedicinesService', () => {
  let service: MedicinesService;
  let mockRepo: Record<string, jest.Mock>;

  const dto: CreateMedicineDto = {
    title: 'Парацетамол 500',
    price: 45.5,
    dosageMg: 500,
    isPrescriptionRequired: false,
    expirationDate: '2028-05-31',
  };
  const stored = { id: 'uuid-1', ...dto };

  beforeEach(async () => {
    mockRepo = {
      create: jest.fn().mockImplementation((d) => ({ ...d })),
      save: jest.fn().mockImplementation((item) => Promise.resolve({ id: 'uuid-1', ...item })),
      findOneBy: jest.fn(),
      findOne: jest.fn(),
      findAndCount: jest.fn(),
      softDelete: jest.fn().mockResolvedValue({ affected: 1 }),
      restore: jest.fn().mockResolvedValue({ affected: 1 }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MedicinesService,
        { provide: getRepositoryToken(MedicineEntity), useValue: mockRepo },
      ],
    }).compile();

    service = module.get(MedicinesService);
  });

  it('повинен бути визначений', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('повинен успішно створити новий лікарський засіб', async () => {
      const result = await service.create(dto);

      expect(mockRepo.create).toHaveBeenCalledWith(dto);
      expect(mockRepo.save).toHaveBeenCalledTimes(1);
      expect(result).toEqual(stored);
    });
  });

  describe('findOne', () => {
    it('повинен повернути запис за коректним ID', async () => {
      mockRepo.findOneBy.mockResolvedValue(stored);

      await expect(service.findOne('uuid-1')).resolves.toEqual(stored);
      expect(mockRepo.findOneBy).toHaveBeenCalledWith({ id: 'uuid-1' });
    });

    it('повинен викидати NotFoundException, якщо запис не знайдено', async () => {
      mockRepo.findOneBy.mockResolvedValue(null);

      await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('рахує skip/take та метадані пагінації', async () => {
      mockRepo.findAndCount.mockResolvedValue([[stored], 25]);

      const result = await service.findAll(
        query({ page: 3, limit: 10, sortBy: SortField.Title, order: SortOrder.Asc }),
      );

      expect(mockRepo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20, take: 10, order: { title: 'ASC' } }),
      );
      expect(result).toEqual({
        data: [stored],
        meta: { total: 25, page: 3, limit: 10, totalPages: 3 },
      });
    });

    it('без search не додає умову по title', async () => {
      mockRepo.findAndCount.mockResolvedValue([[], 0]);

      const result = await service.findAll(query());

      expect(mockRepo.findAndCount.mock.calls[0][0].where).toEqual({});
      expect(result.meta.totalPages).toBe(0);
    });

    it('додає ILike-умову та екранує спецсимволи LIKE', async () => {
      mockRepo.findAndCount.mockResolvedValue([[], 0]);

      await service.findAll(query({ search: '50%' }));

      const { where } = mockRepo.findAndCount.mock.calls[0][0];
      expect(where.title).toBeInstanceOf(FindOperator);
      expect(where.title.value).toBe('%50\\%%');
    });
  });

  describe('update', () => {
    it('застосовує зміни до існуючого запису та зберігає його', async () => {
      mockRepo.findOneBy.mockResolvedValue({ ...stored });

      const result = await service.update('uuid-1', { price: 49.9 });

      expect(result.price).toBe(49.9);
      expect(result.title).toBe(dto.title);
      expect(mockRepo.save).toHaveBeenCalledTimes(1);
    });

    it('кидає NotFoundException, якщо запису немає', async () => {
      mockRepo.findOneBy.mockResolvedValue(null);

      await expect(service.update('missing', { price: 1 })).rejects.toThrow(NotFoundException);
      expect(mockRepo.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('виконує soft delete існуючого запису', async () => {
      mockRepo.findOneBy.mockResolvedValue(stored);

      await service.remove('uuid-1');

      expect(mockRepo.softDelete).toHaveBeenCalledWith('uuid-1');
    });

    it('кидає NotFoundException і не видаляє, якщо запису немає', async () => {
      mockRepo.findOneBy.mockResolvedValue(null);

      await expect(service.remove('missing')).rejects.toThrow(NotFoundException);
      expect(mockRepo.softDelete).not.toHaveBeenCalled();
    });
  });

  describe('restore', () => {
    it('відновлює видалений запис (пошук з withDeleted)', async () => {
      mockRepo.findOne.mockResolvedValue({ ...stored, deletedAt: new Date() });

      const result = await service.restore('uuid-1');

      expect(mockRepo.findOne).toHaveBeenCalledWith({ where: { id: 'uuid-1' }, withDeleted: true });
      expect(mockRepo.restore).toHaveBeenCalledWith('uuid-1');
      expect(result).toEqual({ message: 'Сутність успішно відновлена' });
    });

    it('кидає NotFoundException, якщо запису не існує', async () => {
      mockRepo.findOne.mockResolvedValue(null);

      await expect(service.restore('missing')).rejects.toThrow(NotFoundException);
      expect(mockRepo.restore).not.toHaveBeenCalled();
    });
  });
});
