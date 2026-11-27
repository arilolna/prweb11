import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { IsNotExpired } from './is-not-expired.validator';

class Probe {
  @IsNotExpired({ message: 'expired' })
  date: unknown;
}

const check = async (date: unknown) =>
  (await validate(plainToInstance(Probe, { date }))).length === 0;

describe('IsNotExpired', () => {
  const day = 24 * 60 * 60 * 1000;
  const iso = (offsetDays: number) =>
    new Date(Date.now() + offsetDays * day).toISOString().slice(0, 10);

  it('приймає майбутню дату', async () => {
    expect(await check(iso(30))).toBe(true);
  });

  it('приймає сьогоднішню дату', async () => {
    expect(await check(iso(0))).toBe(true);
  });

  it('відхиляє минулу дату', async () => {
    expect(await check(iso(-1))).toBe(false);
  });

  it('відхиляє не-рядок та некоректну дату', async () => {
    expect(await check(12345)).toBe(false);
    expect(await check('не дата')).toBe(false);
  });
});
