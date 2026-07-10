import { Request } from 'express';
import { AuditRequestContext } from './audit-log.service';

export function auditContextFromRequest(request: Request): AuditRequestContext {
  return {
    ipAddress: request.ip ?? null,
    userAgent: request.get('user-agent') ?? null,
  };
}
