import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../src/modules/auth/guards/roles.guard';
import { ROLES_KEY } from '../src/modules/auth/decorators/roles.decorator';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('RolesGuard', () => {
  function contextWithUser(role?: UserRole): ExecutionContext {
    return {
      getHandler: () => contextWithUser,
      getClass: () => RolesGuard,
      switchToHttp: () => ({
        getRequest: () => ({
          user: role ? { role } : undefined,
        }),
      }),
    } as unknown as ExecutionContext;
  }

  it('allows requests when no role metadata is required', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(undefined),
    } as unknown as Reflector;

    expect(new RolesGuard(reflector).canActivate(contextWithUser())).toBe(true);
  });

  it('allows matching roles and rejects missing roles', () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) =>
        key === ROLES_KEY ? [UserRole.ADMIN, UserRole.MERCHANT] : undefined,
      ),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(contextWithUser(UserRole.MERCHANT))).toBe(true);
    expect(guard.canActivate(contextWithUser(UserRole.CONSUMER))).toBe(false);
    expect(guard.canActivate(contextWithUser())).toBe(false);
  });
});
