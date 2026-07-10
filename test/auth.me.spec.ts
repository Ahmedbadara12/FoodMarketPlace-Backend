import { NotFoundException } from '@nestjs/common';
import { AuthController } from '../src/modules/auth/auth.controller';
import { AuthService } from '../src/modules/auth/auth.service';
import { AuthenticatedUser } from '../src/modules/auth/interfaces/authenticated-user.interface';
import { AuditLogService } from '../src/modules/audit/audit-log.service';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('AuthController me', () => {
  const auditLogService = {
    record: jest.fn(),
  } as unknown as AuditLogService;

  it('returns the sanitized authenticated profile', async () => {
    const currentUser: AuthenticatedUser = {
      id: 'user-1',
      email: 'mona@example.com',
      role: UserRole.MERCHANT,
    };
    const authService = {
      me: jest.fn().mockResolvedValue({
        id: 'user-1',
        name: 'Mona Merchant',
        email: 'mona@example.com',
        role: UserRole.MERCHANT,
        phoneNumber: '+201000000000',
      }),
    } as unknown as AuthService;
    const controller = new AuthController(authService, auditLogService);

    await expect(controller.me(currentUser)).resolves.toEqual({
      id: 'user-1',
      name: 'Mona Merchant',
      email: 'mona@example.com',
      role: UserRole.MERCHANT,
      phoneNumber: '+201000000000',
    });
    expect(authService.me).toHaveBeenCalledWith(currentUser);
  });

  it('surfaces missing users as not found', async () => {
    const authService = {
      me: jest.fn().mockRejectedValue(new NotFoundException('User not found')),
    } as unknown as AuthService;
    const controller = new AuthController(authService, auditLogService);

    await expect(
      controller.me({ id: 'missing-user', email: 'x@example.com', role: UserRole.CONSUMER }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
