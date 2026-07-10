import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from '../src/modules/auth/auth.service';
import { RegisterDto } from '../src/modules/auth/dto/register.dto';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { StoreStaffRole } from '../src/modules/merchant-stores/entities/store-staff.entity';
import { StoreStaffService } from '../src/modules/merchant-stores/store-staff.service';
import { Permission } from '../src/modules/auth/permissions/permissions';
import { RbacAccessService } from '../src/modules/rbac/rbac-access.service';
import { User, UserRole } from '../src/modules/users/entities/user.entity';
import { UsersService } from '../src/modules/users/users.service';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

describe('AuthService', () => {
  const user: User = {
    id: 'user-1',
    name: 'Mona Merchant',
    email: 'mona@example.com',
    password: 'hashed-password',
    role: UserRole.MERCHANT,
    phoneNumber: '+201000000000',
    refreshTokenHash: null,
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

  let usersService: jest.Mocked<Pick<UsersService, 'create' | 'findByEmail' | 'findById' | 'setRefreshTokenHash'>>;
  let jwtService: jest.Mocked<Pick<JwtService, 'signAsync'>>;
  let rbacAccessService: jest.Mocked<Pick<RbacAccessService, 'getUserPermissionKeys'>>;
  let storeStaffService: jest.Mocked<Pick<StoreStaffService, 'listStaffRolesForUser'>>;
  let authService: AuthService;

  beforeEach(() => {
    usersService = {
      create: jest.fn(),
      findByEmail: jest.fn(),
      findById: jest.fn(),
      setRefreshTokenHash: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn(),
    };
    rbacAccessService = {
      getUserPermissionKeys: jest.fn().mockResolvedValue([]),
    };
    storeStaffService = {
      listStaffRolesForUser: jest.fn().mockResolvedValue([]),
    };
    authService = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
      {} as NotificationsService,
      rbacAccessService as unknown as RbacAccessService,
      storeStaffService as unknown as StoreStaffService,
    );
    jest.resetAllMocks();
  });

  it('registers a user with a hashed password and returns a token', async () => {
    const dto: RegisterDto = {
      name: 'Mona Merchant',
      email: 'MONA@EXAMPLE.COM',
      password: 'StrongPass123!',
      role: UserRole.MERCHANT,
      phoneNumber: '+201000000000',
    };
    usersService.findByEmail.mockResolvedValue(null);
    usersService.create.mockResolvedValue(user);
    jwtService.signAsync.mockResolvedValueOnce('access-token').mockResolvedValueOnce('refresh-token');
    jest
      .mocked(bcrypt.hash)
      .mockResolvedValueOnce('hashed-password' as never)
      .mockResolvedValueOnce('hashed-refresh-token' as never);

    const result = await authService.register(dto);

    expect(bcrypt.hash).toHaveBeenCalledWith('StrongPass123!', 12);
    expect(usersService.create).toHaveBeenCalledWith({
      name: 'Mona Merchant',
      email: 'mona@example.com',
      password: 'hashed-password',
      role: UserRole.MERCHANT,
      phoneNumber: '+201000000000',
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 'user-1',
      email: 'mona@example.com',
      role: UserRole.MERCHANT,
    });
    expect(usersService.setRefreshTokenHash).toHaveBeenCalledWith('user-1', 'hashed-refresh-token');
    expect(result).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: {
        id: 'user-1',
        name: 'Mona Merchant',
        email: 'mona@example.com',
        role: UserRole.MERCHANT,
        phoneNumber: '+201000000000',
        permissions: [],
        storeStaffRoles: [],
      },
    });
  });

  it('rejects registration when the email already exists', async () => {
    usersService.findByEmail.mockResolvedValue(user);

    await expect(
      authService.register({
        name: 'Mona Merchant',
        email: 'mona@example.com',
        password: 'StrongPass123!',
        role: UserRole.MERCHANT,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects public registration for privileged roles', async () => {
    usersService.findByEmail.mockResolvedValue(null);

    await expect(
      authService.register({
        name: 'Root Admin',
        email: 'root@example.com',
        password: 'StrongPass123!',
        role: UserRole.SUPERADMIN,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      authService.register({
        name: 'Admin',
        email: 'admin2@example.com',
        password: 'StrongPass123!',
        role: UserRole.ADMIN,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(usersService.create).not.toHaveBeenCalled();
  });

  it('logs in with valid credentials and rejects invalid passwords', async () => {
    usersService.findByEmail.mockResolvedValue(user);
    jwtService.signAsync.mockResolvedValueOnce('access-token').mockResolvedValueOnce('refresh-token');
    jest.mocked(bcrypt.hash).mockResolvedValue('hashed-refresh-token' as never);
    jest.mocked(bcrypt.compare).mockResolvedValueOnce(true as never).mockResolvedValueOnce(false as never);

    await expect(
      authService.login({ email: 'mona@example.com', password: 'StrongPass123!' }),
    ).resolves.toMatchObject({ accessToken: 'access-token', refreshToken: 'refresh-token' });

    await expect(
      authService.login({ email: 'mona@example.com', password: 'wrong-password' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects login for inactive users even when the password matches', async () => {
    usersService.findByEmail.mockResolvedValue({ ...user, isActive: false });
    jest.mocked(bcrypt.compare).mockResolvedValue(true as never);

    await expect(
      authService.login({ email: 'mona@example.com', password: 'StrongPass123!' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(usersService.setRefreshTokenHash).not.toHaveBeenCalled();
  });

  it('returns frontend authorization context from me', async () => {
    usersService.findById.mockResolvedValue(user);
    rbacAccessService.getUserPermissionKeys.mockResolvedValue([Permission.STORES_MANAGE, Permission.ORDERS_MANAGE]);
    storeStaffService.listStaffRolesForUser.mockResolvedValue([
      {
        storeId: 'store-1',
        role: StoreStaffRole.MANAGER,
      },
    ]);

    await expect(authService.me({ id: user.id, email: user.email, role: user.role })).resolves.toEqual({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phoneNumber: user.phoneNumber,
      permissions: [Permission.STORES_MANAGE, Permission.ORDERS_MANAGE],
      storeStaffRoles: [
        {
          storeId: 'store-1',
          role: StoreStaffRole.MANAGER,
        },
      ],
    });
  });
});
