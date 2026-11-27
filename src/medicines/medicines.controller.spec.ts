import { Test, TestingModule } from '@nestjs/testing';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { MedicinesController } from './medicines.controller';
import { MedicinesService } from './medicines.service';

describe('MedicinesController', () => {
  let controller: MedicinesController;

  const medicine = { id: 'uuid-1', title: 'Парацетамол 500' };
  const mockService = {
    create: jest.fn().mockResolvedValue(medicine),
    findAll: jest.fn().mockResolvedValue({ data: [medicine], meta: { total: 1 } }),
    findOne: jest.fn().mockResolvedValue(medicine),
    update: jest.fn().mockResolvedValue({ ...medicine, price: 49.9 }),
    remove: jest.fn().mockResolvedValue(undefined),
    restore: jest.fn().mockResolvedValue({ message: 'Сутність успішно відновлена' }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MedicinesController],
      providers: [{ provide: MedicinesService, useValue: mockService }],
    })
      // JWT-гард перевіряється окремо (jwt-auth.guard.spec.ts та E2E)
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(MedicinesController);
  });

  it('create() передає DTO у сервіс і повертає результат', async () => {
    const dto = { title: 'Парацетамол 500' } as CreateMedicineDto;
    await expect(controller.create(dto)).resolves.toEqual(medicine);
    expect(mockService.create).toHaveBeenCalledWith(dto);
  });

  it('findAll() передає параметри запиту у сервіс', async () => {
    const query = { page: 1, limit: 10 } as PaginationQueryDto;
    const result = await controller.findAll(query);
    expect(mockService.findAll).toHaveBeenCalledWith(query);
    expect(result.data).toHaveLength(1);
  });

  it('findOne() викликає сервіс з ID', async () => {
    await expect(controller.findOne('uuid-1')).resolves.toEqual(medicine);
    expect(mockService.findOne).toHaveBeenCalledWith('uuid-1');
  });

  it('update() передає ID та DTO у сервіс', async () => {
    const result = await controller.update('uuid-1', { price: 49.9 });
    expect(mockService.update).toHaveBeenCalledWith('uuid-1', { price: 49.9 });
    expect(result.price).toBe(49.9);
  });

  it('remove() викликає сервіс з ID', async () => {
    await controller.remove('uuid-1');
    expect(mockService.remove).toHaveBeenCalledWith('uuid-1');
  });

  it('restore() викликає сервіс з ID', async () => {
    await expect(controller.restore('uuid-1')).resolves.toEqual({
      message: 'Сутність успішно відновлена',
    });
    expect(mockService.restore).toHaveBeenCalledWith('uuid-1');
  });
});
