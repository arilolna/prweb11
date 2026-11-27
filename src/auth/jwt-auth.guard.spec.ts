import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';

const ctx = (authorization?: string) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ headers: { authorization } }) }),
  }) as unknown as ExecutionContext;

describe('JwtAuthGuard', () => {
  const jwtService = { verifyAsync: jest.fn() };
  const guard = new JwtAuthGuard(jwtService as any);

  beforeEach(() => jest.clearAllMocks());

  it('пропускає запит із валідним токеном', async () => {
    jwtService.verifyAsync.mockResolvedValue({ sub: 'admin' });
    await expect(guard.canActivate(ctx('Bearer good'))).resolves.toBe(true);
    expect(jwtService.verifyAsync).toHaveBeenCalledWith('good');
  });

  it('відхиляє запит без заголовка Authorization', async () => {
    await expect(guard.canActivate(ctx())).rejects.toThrow(UnauthorizedException);
  });

  it('відхиляє схему, відмінну від Bearer', async () => {
    await expect(guard.canActivate(ctx('Basic abc'))).rejects.toThrow(UnauthorizedException);
  });

  it('відхиляє недійсний токен', async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error('jwt malformed'));
    await expect(guard.canActivate(ctx('Bearer bad'))).rejects.toThrow(UnauthorizedException);
  });
});
