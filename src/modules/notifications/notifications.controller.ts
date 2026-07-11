import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { AuditLogService } from '../audit/audit-log.service';
import { auditContextFromRequest } from '../audit/audit-request-context';
import { AuditLogAction, AuditLogResourceType } from '../audit/entities/audit-log.entity';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { Permission } from '../auth/permissions/permissions';
import { UserRole } from '../users/entities/user.entity';
import { CreateNotificationCampaignDto } from './dto/create-notification-campaign.dto';
import { CreateNotificationRecordDto } from './dto/create-notification-record.dto';
import { CreateNotificationSuppressionDto } from './dto/create-notification-suppression.dto';
import { CreateNotificationTemplateDto } from './dto/create-notification-template.dto';
import { ListNotificationRecordsQueryDto } from './dto/list-notification-records-query.dto';
import { UpdateNotificationPreferencesDto } from './dto/update-notification-preferences.dto';
import { NotificationCampaign } from './entities/notification-campaign.entity';
import { NotificationPreference } from './entities/notification-preference.entity';
import { NotificationRecord } from './entities/notification-record.entity';
import { NotificationSuppression } from './entities/notification-suppression.entity';
import { NotificationTemplate } from './entities/notification-template.entity';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Get('notifications/preferences')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSUMER, UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Get current user notification preferences' })
  @ApiEnvelopeOk()
  getMyPreferences(@CurrentUser() user: AuthenticatedUser): Promise<NotificationPreference> {
    return this.notificationsService.getMyPreferences(user.id);
  }

  @Patch('notifications/preferences')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSUMER, UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Update current user notification preferences' })
  @ApiEnvelopeOk()
  updateMyPreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateNotificationPreferencesDto,
  ): Promise<NotificationPreference> {
    return this.notificationsService.updateMyPreferences(user.id, dto);
  }

  @Get('notifications/inbox')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSUMER, UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Get current user notification inbox' })
  @ApiEnvelopeOk()
  listMyNotifications(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListNotificationRecordsQueryDto,
  ): Promise<PaginatedResult<NotificationRecord>> {
    return this.notificationsService.listMyNotifications(user.id, query);
  }

  @Patch('notifications/inbox/:notificationId/read')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSUMER, UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Mark current user notification as read' })
  @ApiEnvelopeOk()
  markAsRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param('notificationId') notificationId: string,
  ): Promise<NotificationRecord> {
    return this.notificationsService.markAsRead(user.id, notificationId);
  }

  @Get('admin/communications/dashboard')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.COMMUNICATIONS_READ)
  @ApiOperation({ summary: 'Admin communications dashboard' })
  @ApiEnvelopeOk()
  getDashboard(): Promise<Record<string, unknown>> {
    return this.notificationsService.getCommunicationDashboard();
  }

  @Get('admin/communications/notifications')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.COMMUNICATIONS_READ)
  @ApiOperation({ summary: 'Admin list notification records' })
  @ApiEnvelopeOk()
  listNotifications(@Query() query: ListNotificationRecordsQueryDto): Promise<PaginatedResult<NotificationRecord>> {
    return this.notificationsService.listNotifications(query);
  }

  @Post('admin/communications/notifications')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.COMMUNICATIONS_MANAGE)
  @ApiOperation({ summary: 'Admin create a notification record' })
  @ApiEnvelopeCreated()
  async createNotification(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateNotificationRecordDto,
    @Req() request: Request,
  ): Promise<NotificationRecord> {
    const notification = await this.notificationsService.createNotificationRecord(dto);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.NOTIFICATION_CREATED,
      resourceType: AuditLogResourceType.NOTIFICATION,
      resourceId: notification.id,
      metadata: { userId: dto.userId, channel: dto.channel, category: dto.category },
      ...auditContextFromRequest(request),
    });
    return notification;
  }

  @Get('admin/communications/templates')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.COMMUNICATIONS_READ)
  @ApiOperation({ summary: 'Admin list notification templates' })
  @ApiEnvelopeOk()
  listTemplates(): Promise<NotificationTemplate[]> {
    return this.notificationsService.listTemplates();
  }

  @Post('admin/communications/templates')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.COMMUNICATIONS_MANAGE)
  @ApiOperation({ summary: 'Admin create a notification template' })
  @ApiEnvelopeCreated()
  async createTemplate(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateNotificationTemplateDto,
    @Req() request: Request,
  ): Promise<NotificationTemplate> {
    const template = await this.notificationsService.createTemplate(dto);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.NOTIFICATION_TEMPLATE_CREATED,
      resourceType: AuditLogResourceType.NOTIFICATION_TEMPLATE,
      resourceId: template.id,
      metadata: { key: template.key, category: template.category, channel: template.channel },
      ...auditContextFromRequest(request),
    });
    return template;
  }

  @Get('admin/communications/campaigns')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.COMMUNICATIONS_READ)
  @ApiOperation({ summary: 'Admin list notification campaigns' })
  @ApiEnvelopeOk()
  listCampaigns(): Promise<NotificationCampaign[]> {
    return this.notificationsService.listCampaigns();
  }

  @Post('admin/communications/campaigns')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.COMMUNICATIONS_MANAGE)
  @ApiOperation({ summary: 'Admin create a notification campaign' })
  @ApiEnvelopeCreated()
  async createCampaign(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateNotificationCampaignDto,
    @Req() request: Request,
  ): Promise<NotificationCampaign> {
    const campaign = await this.notificationsService.createCampaign(user, dto);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.NOTIFICATION_CAMPAIGN_CREATED,
      resourceType: AuditLogResourceType.NOTIFICATION_CAMPAIGN,
      resourceId: campaign.id,
      metadata: { name: campaign.name, status: campaign.status, channel: campaign.channel },
      ...auditContextFromRequest(request),
    });
    return campaign;
  }

  @Get('admin/communications/users/:userId/timeline')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.COMMUNICATIONS_READ)
  @ApiOperation({ summary: 'Admin get user communication timeline' })
  @ApiEnvelopeOk()
  getUserTimeline(@Param('userId') userId: string): Promise<NotificationRecord[]> {
    return this.notificationsService.getUserTimeline(userId);
  }

  @Get('admin/communications/suppressions')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.COMMUNICATIONS_READ)
  @ApiOperation({ summary: 'Admin list communication suppressions' })
  @ApiEnvelopeOk()
  listSuppressions(): Promise<NotificationSuppression[]> {
    return this.notificationsService.listSuppressions();
  }

  @Post('admin/communications/suppressions')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.COMMUNICATIONS_MANAGE)
  @ApiOperation({ summary: 'Admin create communication suppression' })
  @ApiEnvelopeCreated()
  async createSuppression(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateNotificationSuppressionDto,
    @Req() request: Request,
  ): Promise<NotificationSuppression> {
    const suppression = await this.notificationsService.createSuppression(dto);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.NOTIFICATION_SUPPRESSION_CREATED,
      resourceType: AuditLogResourceType.NOTIFICATION_SUPPRESSION,
      resourceId: suppression.id,
      metadata: { userId: suppression.userId, channel: suppression.channel },
      ...auditContextFromRequest(request),
    });
    return suppression;
  }
}
