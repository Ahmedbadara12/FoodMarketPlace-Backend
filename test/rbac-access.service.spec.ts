import { RbacAccessService } from '../src/modules/rbac/rbac-access.service';
import { Permission } from '../src/modules/auth/permissions/permissions';
import { UserRoleAssignment } from '../src/modules/rbac/entities/user-role-assignment.entity';

describe('RbacAccessService', () => {
  const assignments = [
    {
      role: {
        rolePermissions: [
          { permission: { key: Permission.USERS_MANAGE } },
          { permission: { key: Permission.STORES_MANAGE } },
        ],
      },
    },
    {
      role: {
        rolePermissions: [
          { permission: { key: Permission.USERS_MANAGE } },
        ],
      },
    },
  ] as UserRoleAssignment[];

  it('loads unique permission keys for a user from dynamic RBAC role assignments', async () => {
    const repository = {
      find: jest.fn().mockResolvedValue(assignments),
    };
    const service = new RbacAccessService(repository as never);

    await expect(service.getUserPermissionKeys('user-1')).resolves.toEqual([
      Permission.USERS_MANAGE,
      Permission.STORES_MANAGE,
    ]);
    expect(repository.find).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      relations: { role: { rolePermissions: { permission: true } } },
    });
  });

  it('caches user permissions and allows invalidation after RBAC changes', async () => {
    const repository = {
      find: jest
        .fn()
        .mockResolvedValueOnce(assignments)
        .mockResolvedValueOnce([
          {
            role: {
              rolePermissions: [{ permission: { key: Permission.AUDIT_READ } }],
            },
          },
        ]),
    };
    const service = new RbacAccessService(repository as never);

    await service.getUserPermissionKeys('user-1');
    await service.getUserPermissionKeys('user-1');
    expect(repository.find).toHaveBeenCalledTimes(1);

    service.invalidateUser('user-1');

    await expect(service.getUserPermissionKeys('user-1')).resolves.toEqual([Permission.AUDIT_READ]);
    expect(repository.find).toHaveBeenCalledTimes(2);
  });
});
