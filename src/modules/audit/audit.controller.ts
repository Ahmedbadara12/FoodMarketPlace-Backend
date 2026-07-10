import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permission } from '../auth/permissions/permissions';
import { AuditLogService } from './audit-log.service';
import { ListAuditLogsQueryDto } from './dto/list-audit-logs-query.dto';
import { AuditLog } from './entities/audit-log.entity';

@ApiTags('audit')
@ApiBearerAuth()
@Controller('admin/audit-logs')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AuditController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @Get()
  @Permissions(Permission.AUDIT_READ)
  @ApiOperation({ summary: 'Admin list of security and operational audit logs' })
  @ApiEnvelopeOk()
  listAuditLogs(@Query() query: ListAuditLogsQueryDto): Promise<PaginatedResult<AuditLog>> {
    return this.auditLogService.list(query);
  }
}
