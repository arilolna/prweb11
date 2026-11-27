import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  const jwt = { signAsync: jest.fn().mockResolvedValue('signed.jwt.token') };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [AuthService, { provide: JwtService, useValue: jwt }],
    }).compile();
    service = module.get(AuthService);
  });

  it('видає токен за правильних облікових даних', async () => {
    const result = await service.login({ username: 'admin', password: 'admin123' });
    expect(result).toEqual({ access_token: 'signed.jwt.token' });
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 'admin', role: 'admin' });
  });

  it('кидає UnauthorizedException за неправильного пароля', async () => {
    await expect(service.login({ username: 'admin', password: 'wrong' })).rejects.toThrow(
      UnauthorizedException,
    );
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });
});
