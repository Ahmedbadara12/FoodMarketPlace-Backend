import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterDto } from '../src/modules/auth/dto/register.dto';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('RegisterDto', () => {
  it('rejects role from public registration payloads', async () => {
    const dto = plainToInstance(RegisterDto, {
      name: 'Root Admin',
      email: 'root@example.com',
      password: 'StrongPass123!',
      role: UserRole.SUPERADMIN,
    });

    const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });

    expect(errors.map((error) => error.property)).toContain('role');
  });
});
