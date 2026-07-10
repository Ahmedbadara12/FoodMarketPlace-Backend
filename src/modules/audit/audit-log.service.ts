import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { normalizePagination, toPaginatedResult } from '../../common/pagination/pagination.util';
import { ListAuditLogsQueryDto } from './dto/list-audit-logs-query.dto';
import { AuditLog, AuditLogAction, AuditLogResourceType } from './entities/audit-log.entity';

export interface AuditRequestContext {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface RecordAuditLogInput extends AuditRequestContext {
  actorUserId?: string | null;
  action: AuditLogAction;
  resourceType: AuditLogResourceType;
  resourceId?: string | null;
  metadata?: Record<string, unknown> | null;
}

@Injectable()
export class AuditLogService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogsRepository: Repository<AuditLog>,
  ) {}

  async record(input: RecordAuditLogInput): Promise<AuditLog> {
    const auditLog = this.auditLogsRepository.create({
      actorUserId: input.actorUserId ?? null,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId ?? null,
      metadata: input.metadata ?? null,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
    });

    return this.auditLogsRepository.save(auditLog);
  }

  async list(query: ListAuditLogsQueryDto = {}): Promise<PaginatedResult<AuditLog>> {
    const { page, limit, skip } = normalizePagination(query);
    const where = this.buildWhere(query);
    const [items, totalItems] = await this.auditLogsRepository.findAndCount({
      ...(where ? { where } : {}),
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return toPaginatedResult(items, totalItems, page, limit);
  }

  private buildWhere(query: ListAuditLogsQueryDto): FindOptionsWhere<AuditLog> | undefined {
    const where: FindOptionsWhere<AuditLog> = {};

    if (query.action) {
      where.action = query.action;
    }

    if (query.resourceType) {
      where.resourceType = query.resourceType;
    }

    if (query.resourceId) {
      where.resourceId = query.resourceId;
    }

    if (query.actorUserId) {
      where.actorUserId = query.actorUserId;
    }

    return Object.keys(where).length > 0 ? where : undefined;
  }
}
