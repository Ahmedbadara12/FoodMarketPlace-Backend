import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { normalizePagination, toPaginatedResult } from '../../common/pagination/pagination.util';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../users/entities/user.entity';
import { CreateNotificationCampaignDto } from './dto/create-notification-campaign.dto';
import { CreateNotificationRecordDto } from './dto/create-notification-record.dto';
import { CreateNotificationSuppressionDto } from './dto/create-notification-suppression.dto';
import { CreateNotificationTemplateDto } from './dto/create-notification-template.dto';
import { ListNotificationRecordsQueryDto } from './dto/list-notification-records-query.dto';
import { UpdateNotificationPreferencesDto } from './dto/update-notification-preferences.dto';
import { NotificationCampaign, NotificationCampaignStatus } from './entities/notification-campaign.entity';
import { NotificationPreference } from './entities/notification-preference.entity';
import {
  NotificationCategory,
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationRecord,
} from './entities/notification-record.entity';
import { NotificationSuppression } from './entities/notification-suppression.entity';
import { NotificationTemplate } from './entities/notification-template.entity';
import { OrderStatusEvent } from './interfaces/order-status-event.interface';
import { NotificationGateway } from './notification.gateway';
import { NotificationResult, NotificationUser } from './interfaces/notification-result.interface';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(NotificationPreference)
    private readonly preferencesRepository: Repository<NotificationPreference>,
    @InjectRepository(NotificationRecord)
    private readonly recordsRepository: Repository<NotificationRecord>,
    @InjectRepository(NotificationTemplate)
    private readonly templatesRepository: Repository<NotificationTemplate>,
    @InjectRepository(NotificationCampaign)
    private readonly campaignsRepository: Repository<NotificationCampaign>,
    @InjectRepository(NotificationSuppression)
    private readonly suppressionsRepository: Repository<NotificationSuppression>,
    private readonly notificationGateway?: NotificationGateway,
  ) {}

  async sendPasswordReset(user: NotificationUser, resetToken: string): Promise<NotificationResult> {
    this.logger.log(
      `Password reset notification queued for ${user.email}. Development token: ${resetToken}`,
    );

    await this.createNotificationRecord({
      userId: user.id,
      channel: NotificationChannel.EMAIL,
      category: NotificationCategory.SECURITY,
      deliveryStatus: NotificationDeliveryStatus.QUEUED,
      title: 'Password reset requested',
      body: `Development reset token: ${resetToken}`,
      templateKey: 'auth.password_reset',
    });

    return { queued: true };
  }

  async emitOrderStatusChanged(event: OrderStatusEvent): Promise<void> {
    await this.createNotificationRecord({
      userId: event.consumerId,
      channel: NotificationChannel.IN_APP,
      category: NotificationCategory.ORDER,
      deliveryStatus: NotificationDeliveryStatus.DELIVERED,
      title: `Order ${event.status}`,
      body: event.message,
      deepLink: `/orders/${event.orderId}`,
      templateKey: 'orders.status_changed',
      metadata: {
        orderId: event.orderId,
        previousStatus: event.previousStatus,
        status: event.status,
        timestamp: event.timestamp,
      },
    });
    this.notificationGateway?.emitOrderStatusChanged(event);
  }

  async getMyPreferences(userId: string): Promise<NotificationPreference> {
    return this.getOrCreatePreferences(userId);
  }

  async updateMyPreferences(
    userId: string,
    dto: UpdateNotificationPreferencesDto,
  ): Promise<NotificationPreference> {
    const preferences = await this.getOrCreatePreferences(userId);
    Object.assign(preferences, dto);
    return this.preferencesRepository.save(preferences);
  }

  async listMyNotifications(
    userId: string,
    query: ListNotificationRecordsQueryDto = {},
  ): Promise<PaginatedResult<NotificationRecord>> {
    return this.listNotifications({ ...query, userId });
  }

  async markAsRead(userId: string, notificationId: string): Promise<NotificationRecord> {
    const record = await this.recordsRepository.findOne({ where: { id: notificationId, userId } });

    if (!record) {
      throw new Error('Notification not found');
    }

    record.isRead = true;
    record.readAt = new Date();
    return this.recordsRepository.save(record);
  }

  async listNotifications(query: ListNotificationRecordsQueryDto = {}): Promise<PaginatedResult<NotificationRecord>> {
    const { page, limit, skip } = normalizePagination(query);
    const where = {
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.channel ? { channel: query.channel } : {}),
      ...(query.deliveryStatus ? { deliveryStatus: query.deliveryStatus } : {}),
    };
    const [items, totalItems] = await this.recordsRepository.findAndCount({
      where,
      relations: { user: true },
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return toPaginatedResult(items, totalItems, page, limit);
  }

  async createNotificationRecord(dto: CreateNotificationRecordDto): Promise<NotificationRecord> {
    const suppression = await this.suppressionsRepository.findOne({
      where: { userId: dto.userId, channel: dto.channel, isActive: true },
    });

    const record = this.recordsRepository.create({
      userId: dto.userId,
      channel: dto.channel,
      category: dto.category,
      deliveryStatus: suppression ? NotificationDeliveryStatus.SUPPRESSED : dto.deliveryStatus ?? NotificationDeliveryStatus.QUEUED,
      title: dto.title,
      body: dto.body,
      deepLink: dto.deepLink ?? null,
      isRead: false,
      readAt: null,
      templateKey: dto.templateKey ?? null,
      campaignId: dto.campaignId ?? null,
      metadata: dto.metadata ?? null,
      failureReason: suppression ? suppression.reason : null,
    });

    return this.recordsRepository.save(record);
  }

  async createTemplate(dto: CreateNotificationTemplateDto): Promise<NotificationTemplate> {
    const template = this.templatesRepository.create({
      ...dto,
      variables: dto.variables ?? null,
      isActive: dto.isActive ?? true,
    });
    return this.templatesRepository.save(template);
  }

  async listTemplates(): Promise<NotificationTemplate[]> {
    return this.templatesRepository.find({ order: { createdAt: 'DESC' } });
  }

  async createCampaign(actor: AuthenticatedUser, dto: CreateNotificationCampaignDto): Promise<NotificationCampaign> {
    const campaign = this.campaignsRepository.create({
      ...dto,
      status: dto.status ?? NotificationCampaignStatus.DRAFT,
      audienceRules: dto.audienceRules ?? null,
      scheduledFor: dto.scheduledFor ? new Date(dto.scheduledFor) : null,
      sentAt: dto.status === NotificationCampaignStatus.SENT ? new Date() : null,
      createdByUserId: actor.id,
    });
    return this.campaignsRepository.save(campaign);
  }

  async listCampaigns(): Promise<NotificationCampaign[]> {
    return this.campaignsRepository.find({ relations: { createdBy: true }, order: { createdAt: 'DESC' } });
  }

  async createSuppression(dto: CreateNotificationSuppressionDto): Promise<NotificationSuppression> {
    return this.suppressionsRepository.save(
      this.suppressionsRepository.create({
        userId: dto.userId,
        channel: dto.channel,
        reason: dto.reason,
        isActive: true,
      }),
    );
  }

  async listSuppressions(): Promise<NotificationSuppression[]> {
    return this.suppressionsRepository.find({ relations: { user: true }, order: { createdAt: 'DESC' } });
  }

  async getCommunicationDashboard(): Promise<Record<string, unknown>> {
    const records = await this.recordsRepository.find();
    const total = records.length;
    const delivered = records.filter((record) => record.deliveryStatus === NotificationDeliveryStatus.DELIVERED).length;
    const failed = records.filter((record) => record.deliveryStatus === NotificationDeliveryStatus.FAILED).length;
    const suppressed = records.filter((record) => record.deliveryStatus === NotificationDeliveryStatus.SUPPRESSED).length;

    return {
      totalNotifications: total,
      deliveredCount: delivered,
      failedCount: failed,
      suppressedCount: suppressed,
      deliveryRate: total === 0 ? 0 : Number(((delivered / total) * 100).toFixed(2)),
      channelMix: this.groupCounts(records, (record) => record.channel),
      categoryMix: this.groupCounts(records, (record) => record.category),
    };
  }

  async getUserTimeline(userId: string): Promise<NotificationRecord[]> {
    return this.recordsRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  private async getOrCreatePreferences(userId: string): Promise<NotificationPreference> {
    const existing = await this.preferencesRepository.findOne({ where: { userId } });
    if (existing) {
      return existing;
    }

    return this.preferencesRepository.save(this.preferencesRepository.create({ userId }));
  }

  private groupCounts<T>(items: T[], keySelector: (item: T) => string): Record<string, number> {
    return items.reduce<Record<string, number>>((acc, item) => {
      const key = keySelector(item);
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {});
  }
}
