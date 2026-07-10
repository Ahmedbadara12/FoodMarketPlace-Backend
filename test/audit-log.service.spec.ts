import { Repository } from 'typeorm';
import { AuditLog, AuditLogAction, AuditLogResourceType } from '../src/modules/audit/entities/audit-log.entity';
import { AuditLogService } from '../src/modules/audit/audit-log.service';

describe('AuditLogService', () => {
  let repository: {
    create: jest.Mock;
    save: jest.Mock;
    findAndCount: jest.Mock;
  };
  let service: AuditLogService;

  beforeEach(() => {
    repository = {
      create: jest.fn((input) => input),
      save: jest.fn(async (input) => ({ id: 'audit-1', ...input })),
      findAndCount: jest.fn(),
    };
    service = new AuditLogService(repository as unknown as Repository<AuditLog>);
  });

  it('records structured audit events with request context', async () => {
    await expect(
      service.record({
        actorUserId: 'admin-1',
        action: AuditLogAction.STORE_VERIFIED,
        resourceType: AuditLogResourceType.STORE,
        resourceId: 'store-1',
        metadata: { isVerified: true },
        ipAddress: '127.0.0.1',
        userAgent: 'jest',
      }),
    ).resolves.toMatchObject({
      id: 'audit-1',
      actorUserId: 'admin-1',
      action: AuditLogAction.STORE_VERIFIED,
      resourceType: AuditLogResourceType.STORE,
      resourceId: 'store-1',
      metadata: { isVerified: true },
      ipAddress: '127.0.0.1',
      userAgent: 'jest',
    });
  });

  it('paginates audit logs for admin review', async () => {
    repository.findAndCount.mockResolvedValue([[{ id: 'audit-1' }], 21]);

    await expect(service.list({ page: 2, limit: 10 })).resolves.toEqual({
      items: [{ id: 'audit-1' }],
      pagination: {
        page: 2,
        limit: 10,
        totalItems: 21,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: true,
      },
    });
    expect(repository.findAndCount).toHaveBeenCalledWith({
      order: { createdAt: 'DESC' },
      skip: 10,
      take: 10,
    });
  });
});
