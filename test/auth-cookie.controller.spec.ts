import { AuthController } from '../src/modules/auth/auth.controller';
import { AuthService } from '../src/modules/auth/auth.service';
import { UserRole } from '../src/modules/users/entities/user.entity';
import { Response } from 'express';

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

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sets refresh token as an HttpOnly cookie on login and omits it from response body', async () => {
    const authService = {
      login: jest.fn().mockResolvedValue(authResponse),
    } as unknown as AuthService;
    const controller = new AuthController(authService);

    await expect(
      controller.login(
        { email: 'mona@example.com', password: 'StrongPass123!' },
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
    const controller = new AuthController(authService);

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
      response as unknown as Response,
    );
    expect(response.clearCookie).toHaveBeenCalledWith('refreshToken', expect.any(Object));
  });
});
