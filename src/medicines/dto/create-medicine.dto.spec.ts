import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateMedicineDto } from './create-medicine.dto';

const future = '2099-01-01';
const valid = {
  title: 'Парацетамол 500',
  price: 45.5,
  dosageMg: 500,
  isPrescriptionRequired: false,
  expirationDate: future,
};

const errorsFor = async (override: Record<string, unknown>) => {
  const errors = await validate(plainToInstance(CreateMedicineDto, { ...valid, ...override }));
  return errors.map((e) => e.property);
};

describe('CreateMedicineDto (граничні випадки варіанта 5)', () => {
  it('приймає коректні дані', async () => {
    expect(await errorsFor({})).toEqual([]);
  });

  it('відхиляє прострочену дату придатності', async () => {
    expect(await errorsFor({ expirationDate: '2020-01-01' })).toEqual(['expirationDate']);
  });

  it('відхиляє дозування у некоректному форматі ("500mg")', async () => {
    expect(await errorsFor({ dosageMg: '500mg' })).toEqual(['dosageMg']);
  });

  it('відхиляє дробове та від\'ємне дозування', async () => {
    expect(await errorsFor({ dosageMg: 2.5 })).toEqual(['dosageMg']);
    expect(await errorsFor({ dosageMg: -10 })).toEqual(['dosageMg']);
  });

  it('відхиляє від\'ємну ціну та порожню назву', async () => {
    expect((await errorsFor({ price: -1 }))).toEqual(['price']);
    expect((await errorsFor({ title: '' }))).toEqual(['title']);
  });
});
