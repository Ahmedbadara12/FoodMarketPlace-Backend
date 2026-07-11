import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permission } from '../auth/permissions/permissions';
import { CreateAlertRuleDto } from './dto/create-alert-rule.dto';
import { CreateSystemIncidentDto } from './dto/create-system-incident.dto';
import { AlertRule } from './entities/alert-rule.entity';
import { SystemIncident } from './entities/system-incident.entity';
import { MonitoringService } from './monitoring.service';

@ApiTags('monitoring')
@ApiBearerAuth()
@Controller('admin/monitoring')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class MonitoringController {
  constructor(private readonly monitoringService: MonitoringService) {}

  @Get('overview')
  @Permissions(Permission.MONITORING_READ)
  @ApiOperation({ summary: 'Admin system health overview' })
  @ApiEnvelopeOk()
  getOverview(): Promise<Record<string, unknown>> {
    return this.monitoringService.getSystemOverview();
  }

  @Get('jobs')
  @Permissions(Permission.MONITORING_READ)
  @ApiOperation({ summary: 'Admin job queue monitor' })
  @ApiEnvelopeOk()
  getJobs(): Promise<Record<string, unknown>> {
    return this.monitoringService.getJobQueueMonitor();
  }

  @Get('notifications')
  @Permissions(Permission.MONITORING_READ)
  @ApiOperation({ summary: 'Admin notification delivery monitor' })
  @ApiEnvelopeOk()
  getNotifications(): Promise<Record<string, unknown>> {
    return this.monitoringService.getNotificationDeliveryMonitor();
  }

  @Get('payments')
  @Permissions(Permission.MONITORING_READ)
  @ApiOperation({ summary: 'Admin payments and checkout health' })
  @ApiEnvelopeOk()
  getPayments(): Promise<Record<string, unknown>> {
    return this.monitoringService.getPaymentsHealth();
  }

  @Get('support')
  @Permissions(Permission.MONITORING_READ)
  @ApiOperation({ summary: 'Admin support and ops reliability' })
  @ApiEnvelopeOk()
  getSupport(): Promise<Record<string, unknown>> {
    return this.monitoringService.getSupportReliability();
  }

  @Get('infrastructure')
  @Permissions(Permission.MONITORING_READ)
  @ApiOperation({ summary: 'Admin infrastructure detail' })
  @ApiEnvelopeOk()
  getInfrastructure(): Promise<Record<string, unknown>> {
    return this.monitoringService.getInfrastructureDetail();
  }

  @Get('incidents')
  @Permissions(Permission.MONITORING_READ)
  @ApiOperation({ summary: 'Admin incident timeline' })
  @ApiEnvelopeOk()
  listIncidents(): Promise<SystemIncident[]> {
    return this.monitoringService.listIncidents();
  }

  @Post('incidents')
  @Permissions(Permission.MONITORING_MANAGE)
  @ApiOperation({ summary: 'Admin create or log a system incident' })
  @ApiEnvelopeCreated()
  createIncident(@Body() dto: CreateSystemIncidentDto): Promise<SystemIncident> {
    return this.monitoringService.createIncident(dto);
  }

  @Get('alert-rules')
  @Permissions(Permission.MONITORING_READ)
  @ApiOperation({ summary: 'Admin list alert rules and thresholds' })
  @ApiEnvelopeOk()
  listAlertRules(): Promise<AlertRule[]> {
    return this.monitoringService.listAlertRules();
  }

  @Post('alert-rules')
  @Permissions(Permission.MONITORING_MANAGE)
  @ApiOperation({ summary: 'Admin create alert rule or threshold' })
  @ApiEnvelopeCreated()
  createAlertRule(@Body() dto: CreateAlertRuleDto): Promise<AlertRule> {
    return this.monitoringService.createAlertRule(dto);
  }
}
