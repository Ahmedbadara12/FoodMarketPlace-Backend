import { Request, Response } from 'express';
import { AuthController } from '../src/modules/auth/auth.controller';
import { AuthService } from '../src/modules/auth/auth.service';
import { AuditLogService } from '../src/modules/audit/audit-log.service';
import { AuditLogAction, AuditLogResourceType } from '../src/modules/audit/entities/audit-log.entity';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('AuthController security endpoints', () => {
  const currentUser = {
    id: 'user-1',
    email: 'mona@example.com',
    role: UserRole.MERCHANT,
  };
  const request = {
    ip: '127.0.0.1',
    get: jest.fn(() => 'jest-agent'),
  } as unknown as Request;
  const response = {
    clearCookie: jest.fn(),
  };
  let authService: {
    changePassword: jest.Mock;
    logoutAll: jest.Mock;
  };
  let auditLogService: { record: jest.Mock };
  let controller: AuthController;

  beforeEach(() => {
    authService = {
      changePassword: jest.fn().mockResolvedValue({ success: true }),
      logoutAll: jest.fn().mockResolvedValue({ success: true }),
    };
    auditLogService = { record: jest.fn().mockResolvedValue({ id: 'audit-1' }) };
    controller = new AuthController(authService as unknown as AuthService, auditLogService as unknown as AuditLogService);
    jest.clearAllMocks();
  });

  it('changes password and records a security audit log', async () => {
    await expect(
      controller.changePassword(
        currentUser,
        { currentPassword: 'OldPass123!', newPassword: 'NewPass123!' },
        request,
      ),
    ).resolves.toEqual({ success: true });
    expect(authService.changePassword).toHaveBeenCalledWith('user-1', {
      currentPassword: 'OldPass123!',
      newPassword: 'NewPass123!',
    });
    expect(auditLogService.record).toHaveBeenCalledWith(expect.objectContaining({
      actorUserId: 'user-1',
      action: AuditLogAction.AUTH_PASSWORD_CHANGED,
      resourceType: AuditLogResourceType.AUTH,
      resourceId: 'user-1',
    }));
  });

  it('logs out all sessions, clears refresh cookie, and records audit log', async () => {
    await expect(
      controller.logoutAll(currentUser, request, response as unknown as Response),
    ).resolves.toEqual({ success: true });
    expect(authService.logoutAll).toHaveBeenCalledWith('user-1');
    expect(response.clearCookie).toHaveBeenCalledWith('refreshToken', expect.any(Object));
    expect(auditLogService.record).toHaveBeenCalledWith(expect.objectContaining({
      actorUserId: 'user-1',
      action: AuditLogAction.AUTH_SESSIONS_REVOKED,
      resourceType: AuditLogResourceType.AUTH,
      resourceId: 'user-1',
    }));
  });
});
