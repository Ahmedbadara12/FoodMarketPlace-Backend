import { AuthController } from '../src/modules/auth/auth.controller';
import { AuthService } from '../src/modules/auth/auth.service';
import { AuditLogService } from '../src/modules/audit/audit-log.service';
import { UserRole } from '../src/modules/users/entities/user.entity';
import { Request, Response } from 'express';

describe('AuthController refresh token cookies', () => {
  const authResponse = {
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    user: {
      id: 'user-1',
      name: 'Mona Merchant',
      email: 'mona@example.com',
      role: UserRole.MERCHANT,
      phoneNumber: null,
    },
  };
  const response = {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
  };
  const request = {
    ip: '127.0.0.1',
    get: jest.fn(() => 'jest'),
  } as unknown as Request;
  const auditLogService = {
    record: jest.fn().mockResolvedValue({}),
  } as unknown as AuditLogService;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sets refresh token as an HttpOnly cookie on login and omits it from response body', async () => {
    const authService = {
      login: jest.fn().mockResolvedValue(authResponse),
    } as unknown as AuthService;
    const controller = new AuthController(authService, auditLogService);

    await expect(
      controller.login(
        { email: 'mona@example.com', password: 'StrongPass123!' },
        request,
        response as unknown as Response,
      ),
    ).resolves.toEqual({
      accessToken: 'access-token',
      user: authResponse.user,
    });
    expect(response.cookie).toHaveBeenCalledWith(
      'refreshToken',
      'refresh-token',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax' }),
    );
  });

  it('refreshes using cookie token and clears cookie on logout', async () => {
    const authService = {
      refresh: jest.fn().mockResolvedValue(authResponse),
      logout: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuthService;
    const controller = new AuthController(authService, auditLogService);

    await expect(
      controller.refresh(
        { id: 'user-1', email: 'mona@example.com', role: UserRole.MERCHANT },
        { cookies: { refreshToken: 'old' } } as never,
        response as unknown as Response,
      ),
    ).resolves.toEqual({ accessToken: 'access-token', user: authResponse.user });
    expect(response.cookie).toHaveBeenCalledWith('refreshToken', 'refresh-token', expect.any(Object));

    await controller.logout(
      { id: 'user-1', email: 'mona@example.com', role: UserRole.MERCHANT },
      request,
      response as unknown as Response,
    );
    expect(response.clearCookie).toHaveBeenCalledWith('refreshToken', expect.any(Object));
  });
});
