import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Permission, ROLE_PERMISSIONS } from '../src/modules/auth/permissions/permissions';
import { PermissionsGuard } from '../src/modules/auth/guards/permissions.guard';
import { PERMISSIONS_KEY } from '../src/modules/auth/decorators/permissions.decorator';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('PermissionsGuard', () => {
  function contextWithRole(role?: UserRole): ExecutionContext {
    return {
      getHandler: () => contextWithRole,
      getClass: () => PermissionsGuard,
      switchToHttp: () => ({
        getRequest: () => ({
          user: role ? { role } : undefined,
        }),
      }),
    } as unknown as ExecutionContext;
  }

  it('maps superadmin and admin to all permissions and consumers to consumer permissions only', () => {
    expect(ROLE_PERMISSIONS[UserRole.SUPERADMIN]).toEqual(Object.values(Permission));
    expect(ROLE_PERMISSIONS[UserRole.ADMIN]).toContain(Permission.USERS_MANAGE);
    expect(ROLE_PERMISSIONS[UserRole.CONSUMER]).not.toContain(Permission.USERS_MANAGE);
  });

  it('allows users with matching permissions and rejects others', () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => (key === PERMISSIONS_KEY ? [Permission.USERS_MANAGE] : undefined)),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    expect(guard.canActivate(contextWithRole(UserRole.SUPERADMIN))).toBe(true);
    expect(guard.canActivate(contextWithRole(UserRole.ADMIN))).toBe(true);
    expect(guard.canActivate(contextWithRole(UserRole.MERCHANT))).toBe(false);
    expect(guard.canActivate(contextWithRole())).toBe(false);
  });
});
