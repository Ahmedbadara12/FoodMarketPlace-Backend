import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from '../src/modules/auth/auth.service';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { User, UserRole } from '../src/modules/users/entities/user.entity';
import { UsersService } from '../src/modules/users/users.service';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

describe('AuthService security hardening', () => {
  const user: User = {
    id: 'user-1',
    name: 'Mona Merchant',
    email: 'mona@example.com',
    password: 'old-password-hash',
    role: UserRole.MERCHANT,
    phoneNumber: '+201000000000',
    refreshTokenHash: 'refresh-hash',
    passwordResetTokenHash: null,
    passwordResetExpiresAt: null,
    merchantStores: [],
    carts: [],
    orders: [],
    payments: [],
    reviews: [],
    roleAssignments: [],
    isActive: true,
    deletedAt: null,
    createdAt: new Date('2026-07-10T10:00:00.000Z'),
    updatedAt: new Date('2026-07-10T10:00:00.000Z'),
  };

  let usersService: jest.Mocked<Pick<UsersService, 'findByIdWithPassword' | 'setRefreshTokenHash' | 'updatePasswordAndClearReset'>>;
  let authService: AuthService;

  beforeEach(() => {
    usersService = {
      findByIdWithPassword: jest.fn(),
      setRefreshTokenHash: jest.fn(),
      updatePasswordAndClearReset: jest.fn(),
    };
    authService = new AuthService(
      usersService as unknown as UsersService,
      {} as JwtService,
      {} as NotificationsService,
    );
    jest.resetAllMocks();
  });

  it('changes password after verifying current password and revokes refresh tokens', async () => {
    usersService.findByIdWithPassword.mockResolvedValue(user);
    jest.mocked(bcrypt.compare).mockResolvedValue(true as never);
    jest.mocked(bcrypt.hash).mockResolvedValue('new-password-hash' as never);

    await expect(
      authService.changePassword('user-1', {
        currentPassword: 'OldPass123!',
        newPassword: 'NewPass123!',
      }),
    ).resolves.toEqual({ success: true });
    expect(bcrypt.compare).toHaveBeenCalledWith('OldPass123!', 'old-password-hash');
    expect(bcrypt.hash).toHaveBeenCalledWith('NewPass123!', 12);
    expect(usersService.updatePasswordAndClearReset).toHaveBeenCalledWith('user-1', 'new-password-hash');
  });

  it('rejects password changes for missing users or wrong current password', async () => {
    usersService.findByIdWithPassword.mockResolvedValueOnce(null);

    await expect(
      authService.changePassword('missing-user', {
        currentPassword: 'OldPass123!',
        newPassword: 'NewPass123!',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    usersService.findByIdWithPassword.mockResolvedValueOnce(user);
    jest.mocked(bcrypt.compare).mockResolvedValue(false as never);

    await expect(
      authService.changePassword('user-1', {
        currentPassword: 'WrongPass123!',
        newPassword: 'NewPass123!',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('logs out all sessions by revoking the stored refresh token hash', async () => {
    await expect(authService.logoutAll('user-1')).resolves.toEqual({ success: true });
    expect(usersService.setRefreshTokenHash).toHaveBeenCalledWith('user-1', null);
  });
});
