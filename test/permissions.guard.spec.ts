import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Permission, ROLE_PERMISSIONS } from '../src/modules/auth/permissions/permissions';
import { PermissionsGuard } from '../src/modules/auth/guards/permissions.guard';
import { PERMISSIONS_KEY } from '../src/modules/auth/decorators/permissions.decorator';
import { UserRole } from '../src/modules/users/entities/user.entity';

interface MockAccessService {
  getUserPermissionKeys: jest.Mock<Promise<Permission[]>, [string]>;
}

describe('PermissionsGuard', () => {
  function contextWithRole(role?: UserRole, id = 'user-1'): ExecutionContext {
    return {
      getHandler: () => contextWithRole,
      getClass: () => PermissionsGuard,
      switchToHttp: () => ({
        getRequest: () => ({
          user: role ? { id, email: `${id}@example.com`, role } : undefined,
        }),
      }),
    } as unknown as ExecutionContext;
  }

  it('maps superadmin and admin to all permissions and consumers to consumer permissions only', () => {
    expect(ROLE_PERMISSIONS[UserRole.SUPERADMIN]).toEqual(Object.values(Permission));
    expect(ROLE_PERMISSIONS[UserRole.ADMIN]).toContain(Permission.USERS_MANAGE);
    expect(ROLE_PERMISSIONS[UserRole.CONSUMER]).not.toContain(Permission.USERS_MANAGE);
  });

  it('allows users with matching permissions and rejects others', async () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => (key === PERMISSIONS_KEY ? [Permission.USERS_MANAGE] : undefined)),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    await expect(Promise.resolve(guard.canActivate(contextWithRole(UserRole.SUPERADMIN)))).resolves.toBe(true);
    await expect(Promise.resolve(guard.canActivate(contextWithRole(UserRole.ADMIN)))).resolves.toBe(true);
    await expect(Promise.resolve(guard.canActivate(contextWithRole(UserRole.MERCHANT)))).resolves.toBe(false);
    await expect(Promise.resolve(guard.canActivate(contextWithRole()))).resolves.toBe(false);
  });

  it('allows access from dynamic RBAC permissions when the static role does not include them', async () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => (key === PERMISSIONS_KEY ? [Permission.USERS_MANAGE] : undefined)),
    } as unknown as Reflector;
    const accessService: MockAccessService = {
      getUserPermissionKeys: jest.fn().mockResolvedValue([Permission.USERS_MANAGE]),
    };
    const guard = new (PermissionsGuard as unknown as new (
      reflector: Reflector,
      accessService: MockAccessService,
    ) => PermissionsGuard)(reflector, accessService);

    await expect(Promise.resolve(guard.canActivate(contextWithRole(UserRole.CONSUMER)))).resolves.toBe(true);
    expect(accessService.getUserPermissionKeys).toHaveBeenCalledWith('user-1');
  });

  it('keeps superadmin as a local bypass without querying dynamic permissions', async () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => (key === PERMISSIONS_KEY ? [Permission.USERS_MANAGE] : undefined)),
    } as unknown as Reflector;
    const accessService: MockAccessService = {
      getUserPermissionKeys: jest.fn(),
    };
    const guard = new (PermissionsGuard as unknown as new (
      reflector: Reflector,
      accessService: MockAccessService,
    ) => PermissionsGuard)(reflector, accessService);

    await expect(Promise.resolve(guard.canActivate(contextWithRole(UserRole.SUPERADMIN)))).resolves.toBe(true);
    expect(accessService.getUserPermissionKeys).not.toHaveBeenCalled();
  });
});
