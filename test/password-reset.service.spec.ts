import { BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from '../src/modules/auth/auth.service';
import { User, UserRole } from '../src/modules/users/entities/user.entity';
import { UsersService } from '../src/modules/users/users.service';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { JwtService } from '@nestjs/jwt';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

describe('AuthService password reset', () => {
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

  let usersService: jest.Mocked<
    Pick<
      UsersService,
      | 'findByEmail'
      | 'findByPasswordResetToken'
      | 'setPasswordResetToken'
      | 'updatePasswordAndClearReset'
    >
  >;
  let notificationsService: jest.Mocked<Pick<NotificationsService, 'sendPasswordReset'>>;
  let authService: AuthService;

  beforeEach(() => {
    usersService = {
      findByEmail: jest.fn(),
      findByPasswordResetToken: jest.fn(),
      setPasswordResetToken: jest.fn(),
      updatePasswordAndClearReset: jest.fn(),
    };
    notificationsService = {
      sendPasswordReset: jest.fn(),
    };
    authService = new AuthService(
      usersService as unknown as UsersService,
      {} as JwtService,
      notificationsService as unknown as NotificationsService,
    );
    jest.resetAllMocks();
  });

  it('does not reveal whether an email exists when requesting reset', async () => {
    usersService.findByEmail.mockResolvedValue(null);

    await expect(authService.requestPasswordReset('missing@example.com')).resolves.toEqual({
      success: true,
    });
    expect(usersService.setPasswordResetToken).not.toHaveBeenCalled();
    expect(notificationsService.sendPasswordReset).not.toHaveBeenCalled();
  });

  it('stores only a hashed reset token and sends the raw token via notification service', async () => {
    usersService.findByEmail.mockResolvedValue(user);
    jest.mocked(bcrypt.hash).mockResolvedValue('reset-token-hash' as never);

    await authService.requestPasswordReset('mona@example.com');

    expect(usersService.setPasswordResetToken).toHaveBeenCalledWith(
      'user-1',
      'reset-token-hash',
      expect.any(Date),
    );
    expect(notificationsService.sendPasswordReset).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'mona@example.com' }),
      expect.any(String),
    );
  });

  it('resets password and clears reset/refresh tokens when token is valid', async () => {
    usersService.findByPasswordResetToken.mockResolvedValue({
      ...user,
      passwordResetTokenHash: 'reset-token-hash',
      passwordResetExpiresAt: new Date('2026-07-10T13:00:00.000Z'),
    });
    jest.mocked(bcrypt.compare).mockResolvedValue(true as never);
    jest.mocked(bcrypt.hash).mockResolvedValue('new-password-hash' as never);

    await expect(
      authService.resetPassword('raw-reset-token', 'NewPass123!', new Date('2026-07-10T12:00:00.000Z')),
    ).resolves.toEqual({ success: true });

    expect(usersService.updatePasswordAndClearReset).toHaveBeenCalledWith('user-1', 'new-password-hash');
  });

  it('rejects expired or mismatched reset tokens', async () => {
    usersService.findByPasswordResetToken.mockResolvedValue({
      ...user,
      passwordResetTokenHash: 'reset-token-hash',
      passwordResetExpiresAt: new Date('2026-07-10T11:00:00.000Z'),
    });

    await expect(
      authService.resetPassword('raw-reset-token', 'NewPass123!', new Date('2026-07-10T12:00:00.000Z')),
    ).rejects.toBeInstanceOf(BadRequestException);

    usersService.findByPasswordResetToken.mockResolvedValue({
      ...user,
      passwordResetTokenHash: 'reset-token-hash',
      passwordResetExpiresAt: new Date('2026-07-10T13:00:00.000Z'),
    });
    jest.mocked(bcrypt.compare).mockResolvedValue(false as never);

    await expect(
      authService.resetPassword('bad-token', 'NewPass123!', new Date('2026-07-10T12:00:00.000Z')),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
