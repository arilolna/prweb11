import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto';

/**
 * Навчальна авторизація: єдиний адміністратор з даними зі змінних середовища.
 * У реальному проєкті тут була б таблиця користувачів і хешування паролів.
 */
@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  async login(dto: LoginDto): Promise<{ access_token: string }> {
    const adminUser = process.env.ADMIN_USER ?? 'admin';
    const adminPassword = process.env.ADMIN_PASSWORD ?? 'admin123';

    if (dto.username !== adminUser || dto.password !== adminPassword) {
      throw new UnauthorizedException('Невірний логін або пароль');
    }
    const access_token = await this.jwtService.signAsync({
      sub: adminUser,
      role: 'admin',
    });
    return { access_token };
  }
}
