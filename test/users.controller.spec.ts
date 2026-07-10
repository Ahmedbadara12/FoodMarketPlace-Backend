import { UsersController } from '../src/modules/users/users.controller';
import { AuditLogAction, AuditLogResourceType } from '../src/modules/audit/entities/audit-log.entity';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('UsersController audit logging', () => {
  const actor = { id: 'admin-1', email: 'admin@example.com', role: UserRole.ADMIN };
  const request = {
    ip: '127.0.0.1',
    get: jest.fn((header: string) => (header === 'user-agent' ? 'jest-agent' : undefined)),
  };
  let usersService: {
    createManagedUser: jest.Mock;
    deleteUser: jest.Mock;
    listUsers: jest.Mock;
    getUser: jest.Mock;
    updateUser: jest.Mock;
  };
  let auditLogService: { record: jest.Mock };
  let controller: UsersController;

  beforeEach(() => {
    usersService = {
      createManagedUser: jest.fn().mockResolvedValue({ id: 'user-1', email: 'new@example.com' }),
      deleteUser: jest.fn().mockResolvedValue({ success: true }),
      listUsers: jest.fn(),
      getUser: jest.fn(),
      updateUser: jest.fn(),
    };
    auditLogService = { record: jest.fn().mockResolvedValue({ id: 'audit-1' }) };
    controller = new UsersController(usersService as never, auditLogService as never);
  });

  it('records audit logs when admin creates or deletes users', async () => {
    await controller.createUser(
      actor,
      {
        name: 'New User',
        email: 'new@example.com',
        password: 'StrongPass123!',
        role: UserRole.MERCHANT,
      },
      request as never,
    );
    await controller.deleteUser(actor, 'user-1', request as never);

    expect(auditLogService.record).toHaveBeenNthCalledWith(1, expect.objectContaining({
      actorUserId: actor.id,
      action: AuditLogAction.USER_CREATED,
      resourceType: AuditLogResourceType.USER,
      resourceId: 'user-1',
      metadata: {
        email: 'new@example.com',
        role: UserRole.MERCHANT,
      },
      ipAddress: '127.0.0.1',
      userAgent: 'jest-agent',
    }));
    expect(auditLogService.record).toHaveBeenNthCalledWith(2, expect.objectContaining({
      actorUserId: actor.id,
      action: AuditLogAction.USER_DELETED,
      resourceType: AuditLogResourceType.USER,
      resourceId: 'user-1',
    }));
  });
});
