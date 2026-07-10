import { RbacController } from '../src/modules/rbac/rbac.controller';
import { AuditLogAction, AuditLogResourceType } from '../src/modules/audit/entities/audit-log.entity';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('RbacController audit logging', () => {
  const actor = { id: 'superadmin-1', email: 'root@example.com', role: UserRole.SUPERADMIN };
  const request = {
    ip: '127.0.0.1',
    get: jest.fn((header: string) => (header === 'user-agent' ? 'jest-agent' : undefined)),
  };

  let rbacService: {
    createRole: jest.Mock;
    updateRole: jest.Mock;
    deleteRole: jest.Mock;
    setRolePermissions: jest.Mock;
    createPermission: jest.Mock;
    updatePermission: jest.Mock;
    deletePermission: jest.Mock;
    setUserRoles: jest.Mock;
  };
  let auditLogService: { record: jest.Mock };
  let controller: RbacController;

  beforeEach(() => {
    rbacService = {
      createRole: jest.fn().mockResolvedValue({ id: 'role-1', key: 'support' }),
      updateRole: jest.fn().mockResolvedValue({ id: 'role-1', key: 'support' }),
      deleteRole: jest.fn().mockResolvedValue({ success: true }),
      setRolePermissions: jest.fn().mockResolvedValue({ success: true }),
      createPermission: jest.fn().mockResolvedValue({ id: 'permission-1', key: 'reports:read' }),
      updatePermission: jest.fn().mockResolvedValue({ id: 'permission-1', key: 'reports:read' }),
      deletePermission: jest.fn().mockResolvedValue({ success: true }),
      setUserRoles: jest.fn().mockResolvedValue({ success: true }),
    };
    auditLogService = { record: jest.fn().mockResolvedValue({ id: 'audit-1' }) };
    controller = new RbacController(rbacService as never, auditLogService as never);
  });

  it('records audit logs for role mutations', async () => {
    await controller.createRole(actor, { key: 'support', name: 'Support' }, request as never);
    await controller.updateRole(actor, 'role-1', { name: 'Support Lead' }, request as never);
    await controller.deleteRole(actor, 'role-1', request as never);
    await controller.setRolePermissions(actor, 'role-1', { permissionIds: ['permission-1'] }, request as never);

    expect(auditLogService.record).toHaveBeenNthCalledWith(1, expect.objectContaining({
      actorUserId: actor.id,
      action: AuditLogAction.RBAC_ROLE_CREATED,
      resourceType: AuditLogResourceType.RBAC_ROLE,
      resourceId: 'role-1',
    }));
    expect(auditLogService.record).toHaveBeenNthCalledWith(2, expect.objectContaining({
      action: AuditLogAction.RBAC_ROLE_UPDATED,
      metadata: { name: 'Support Lead' },
    }));
    expect(auditLogService.record).toHaveBeenNthCalledWith(3, expect.objectContaining({
      action: AuditLogAction.RBAC_ROLE_DELETED,
      resourceId: 'role-1',
    }));
    expect(auditLogService.record).toHaveBeenNthCalledWith(4, expect.objectContaining({
      action: AuditLogAction.RBAC_ROLE_PERMISSIONS_UPDATED,
      metadata: { permissionIds: ['permission-1'] },
      ipAddress: '127.0.0.1',
      userAgent: 'jest-agent',
    }));
  });

  it('records audit logs for permission and user-role mutations', async () => {
    await controller.createPermission(actor, { key: 'reports:read', name: 'Read Reports' }, request as never);
    await controller.updatePermission(actor, 'permission-1', { name: 'Reports' }, request as never);
    await controller.deletePermission(actor, 'permission-1', request as never);
    await controller.setUserRoles(actor, 'user-1', { roleIds: ['role-1'] }, request as never);

    expect(auditLogService.record).toHaveBeenNthCalledWith(1, expect.objectContaining({
      action: AuditLogAction.RBAC_PERMISSION_CREATED,
      resourceType: AuditLogResourceType.RBAC_PERMISSION,
      resourceId: 'permission-1',
    }));
    expect(auditLogService.record).toHaveBeenNthCalledWith(2, expect.objectContaining({
      action: AuditLogAction.RBAC_PERMISSION_UPDATED,
      metadata: { name: 'Reports' },
    }));
    expect(auditLogService.record).toHaveBeenNthCalledWith(3, expect.objectContaining({
      action: AuditLogAction.RBAC_PERMISSION_DELETED,
      resourceId: 'permission-1',
    }));
    expect(auditLogService.record).toHaveBeenNthCalledWith(4, expect.objectContaining({
      action: AuditLogAction.USER_ROLES_UPDATED,
      resourceType: AuditLogResourceType.USER,
      resourceId: 'user-1',
      metadata: { roleIds: ['role-1'] },
    }));
  });
});
