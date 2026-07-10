import { UnauthorizedException } from '@nestjs/common';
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

describe('AuthService refresh token flow', () => {
  const user: User = {
    id: 'user-1',
    name: 'Mona Merchant',
    email: 'mona@example.com',
    password: 'hashed-password',
    role: UserRole.MERCHANT,
    phoneNumber: '+201000000000',
    refreshTokenHash: 'stored-refresh-hash',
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
    Pick<UsersService, 'create' | 'findByEmail' | 'findByIdWithRefreshToken' | 'setRefreshTokenHash'>
  >;
  let jwtService: jest.Mocked<Pick<JwtService, 'signAsync'>>;
  let authService: AuthService;

  beforeEach(() => {
    usersService = {
      create: jest.fn(),
      findByEmail: jest.fn(),
      findByIdWithRefreshToken: jest.fn(),
      setRefreshTokenHash: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn(),
    };
    authService = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
      {} as NotificationsService,
    );
    jest.resetAllMocks();
  });

  it('returns access token and refresh token while storing only a hash', async () => {
    usersService.findByEmail.mockResolvedValue(user);
    jest.mocked(bcrypt.compare).mockResolvedValue(true as never);
    jest.mocked(bcrypt.hash).mockResolvedValue('new-refresh-hash' as never);
    jwtService.signAsync.mockResolvedValueOnce('access-token').mockResolvedValueOnce('refresh-token');

    const result = await authService.login({ email: 'mona@example.com', password: 'StrongPass123!' });

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBe('refresh-token');
    expect(usersService.setRefreshTokenHash).toHaveBeenCalledWith('user-1', 'new-refresh-hash');
  });

  it('rotates refresh tokens when the stored hash matches', async () => {
    usersService.findByIdWithRefreshToken.mockResolvedValue(user);
    jest.mocked(bcrypt.compare).mockResolvedValue(true as never);
    jest.mocked(bcrypt.hash).mockResolvedValue('rotated-refresh-hash' as never);
    jwtService.signAsync.mockResolvedValueOnce('new-access-token').mockResolvedValueOnce('new-refresh-token');

    await expect(authService.refresh('user-1', 'old-refresh-token')).resolves.toMatchObject({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
    });
    expect(usersService.setRefreshTokenHash).toHaveBeenCalledWith('user-1', 'rotated-refresh-hash');
  });

  it('rejects invalid refresh tokens and clears refresh token on logout', async () => {
    usersService.findByIdWithRefreshToken.mockResolvedValue(user);
    jest.mocked(bcrypt.compare).mockResolvedValue(false as never);

    await expect(authService.refresh('user-1', 'bad-token')).rejects.toBeInstanceOf(UnauthorizedException);

    await authService.logout('user-1');
    expect(usersService.setRefreshTokenHash).toHaveBeenCalledWith('user-1', null);
  });
});
