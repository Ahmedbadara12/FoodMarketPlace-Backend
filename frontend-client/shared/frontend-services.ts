import type {
  JobQueueItemDto,
  LoyaltyEventDto,
  LoyaltyHomeDto,
  MerchantLedgerEntryDto,
  MerchantPayoutHistoryItemDto,
  MerchantPayoutOverviewDto,
  MonitoringOverviewDto,
  NotificationInboxItemDto,
  NotificationPreferencesDto,
  OrderTrackingDto,
  SupportTicketDetailDto,
  SupportTicketListItemDto,
  ReferralDto,
} from './frontend-dtos';
import type { ApiTransport } from './api-client';

type Envelope<T> = { data: T };

export class MonitoringFrontendService {
  constructor(private readonly api: ApiTransport) {}

  async getOverview(): Promise<MonitoringOverviewDto> {
    const response = await this.api.request<Envelope<Record<string, unknown>>>('/api/v1/admin/monitoring/overview');
    const data = response.data;
    return {
      apiStatus: String((data.api as Record<string, unknown>)?.status ?? 'unknown'),
      uptimeSeconds: Number((data.api as Record<string, unknown>)?.uptimeSeconds ?? 0),
      databaseStatus: String((data.database as Record<string, unknown>)?.status ?? 'unknown'),
      databaseLatencyMs: toNullableNumber((data.database as Record<string, unknown>)?.latencyMs),
      redisStatus: String((data.redis as Record<string, unknown>)?.status ?? 'unknown'),
      redisLatencyMs: toNullableNumber((data.redis as Record<string, unknown>)?.latencyMs),
      pendingJobs: Number((data.jobs as Record<string, unknown>)?.pending ?? 0),
      failedJobs: Number((data.jobs as Record<string, unknown>)?.failed ?? 0),
      failedNotifications: Number((data.notifications as Record<string, unknown>)?.failedCount ?? 0),
      failedPayments: Number((data.payments as Record<string, unknown>)?.failedPayments ?? 0),
      openSupportTickets: Number((data.support as Record<string, unknown>)?.openTickets ?? 0),
      activeIncidents: Number((data.incidents as Record<string, unknown>)?.activeCount ?? 0),
    };
  }

  async listJobs(): Promise<JobQueueItemDto[]> {
    const response = await this.api.request<Envelope<{ items: JobQueueItemDto[] }>>('/api/v1/admin/jobs');
    return response.data.items ?? [];
  }
}

export class SupportFrontendService {
  constructor(private readonly api: ApiTransport) {}

  async listMyTickets(): Promise<SupportTicketListItemDto[]> {
    const response = await this.api.request<Envelope<{ items: SupportTicketListItemDto[] }>>('/api/v1/support/tickets/mine');
    return response.data.items ?? [];
  }

  async listAdminTickets(): Promise<SupportTicketListItemDto[]> {
    const response = await this.api.request<Envelope<{ items: SupportTicketListItemDto[] }>>('/api/v1/admin/support/tickets');
    return response.data.items ?? [];
  }

  async getTicket(ticketId: string): Promise<SupportTicketDetailDto> {
    const response = await this.api.request<Envelope<SupportTicketDetailDto>>(`/api/v1/support/tickets/${ticketId}`);
    return response.data;
  }
}

export class LoyaltyFrontendService {
  constructor(private readonly api: ApiTransport) {}

  async getHome(): Promise<LoyaltyHomeDto> {
    const response = await this.api.request<Envelope<Record<string, unknown>>>('/api/v1/loyalty/home');
    const account = (response.data.account ?? {}) as Record<string, unknown>;
    return {
      accountId: String(account.id ?? ''),
      pointsBalance: Number(account.pointsBalance ?? 0),
      tier: String(account.tier ?? 'starter'),
      referralCode: toNullableString(account.referralCode),
      nextTier: toNullableString(response.data.nextTier),
    };
  }

  async listHistory(): Promise<LoyaltyEventDto[]> {
    const response = await this.api.request<Envelope<LoyaltyEventDto[]>>('/api/v1/loyalty/history');
    return response.data;
  }

  async listReferrals(): Promise<ReferralDto[]> {
    const response = await this.api.request<Envelope<ReferralDto[]>>('/api/v1/loyalty/referrals');
    return response.data;
  }
}

export class PayoutsFrontendService {
  constructor(private readonly api: ApiTransport) {}

  async getOverview(): Promise<MerchantPayoutOverviewDto> {
    const response = await this.api.request<Envelope<Record<string, unknown>>>('/api/v1/merchant/payouts/overview');
    return {
      currentBalance: String(response.data.currentBalance ?? '0.00'),
      pendingPayouts: String(response.data.pendingPayouts ?? '0.00'),
      lastPayoutAmount: toNullableString(response.data.lastPayoutAmount),
      lastPayoutAt: toNullableString(response.data.lastPayoutAt),
    };
  }

  async listHistory(): Promise<MerchantPayoutHistoryItemDto[]> {
    const response = await this.api.request<Envelope<{ items: MerchantPayoutHistoryItemDto[] }>>('/api/v1/merchant/payouts/history');
    return response.data.items ?? [];
  }

  async listLedger(): Promise<MerchantLedgerEntryDto[]> {
    const response = await this.api.request<Envelope<MerchantLedgerEntryDto[]>>('/api/v1/merchant/payouts/ledger');
    return response.data;
  }
}

export class CommunicationsFrontendService {
  constructor(private readonly api: ApiTransport) {}

  async getPreferences(): Promise<NotificationPreferencesDto> {
    const response = await this.api.request<Envelope<NotificationPreferencesDto>>('/api/v1/notifications/preferences');
    return response.data;
  }

  async listInbox(): Promise<NotificationInboxItemDto[]> {
    const response = await this.api.request<Envelope<{ items: NotificationInboxItemDto[] }>>('/api/v1/notifications/inbox');
    return response.data.items ?? [];
  }
}

export class LogisticsFrontendService {
  constructor(private readonly api: ApiTransport) {}

  async getConsumerTracking(orderId: string): Promise<OrderTrackingDto> {
    const response = await this.api.request<Envelope<Record<string, unknown>>>(`/api/v1/consumer/orders/${orderId}/tracking`);
    return mapTracking(response.data);
  }

  async getMerchantLiveQueue(storeId: string): Promise<OrderTrackingDto[]> {
    const response = await this.api.request<Envelope<Record<string, unknown>[]>>(`/api/v1/merchant/stores/${storeId}/live-queue`);
    return response.data.map(mapTracking);
  }
}

function mapTracking(data: Record<string, unknown>): OrderTrackingDto {
  return {
    orderId: String(data.orderId ?? ''),
    consumerId: String(data.consumerId ?? ''),
    storeId: String(data.storeId ?? ''),
    orderStatus: String(data.status ?? ''),
    logisticsStatus: toNullableString(data.logisticsStatus),
    estimatedReadyAt: toNullableString(data.estimatedReadyAt),
    latestMessage: toNullableString(data.latestMessage),
    timeline: Array.isArray(data.timeline)
      ? data.timeline.map((item) => {
          const event = item as Record<string, unknown>;
          return {
            id: String(event.id ?? ''),
            status: String(event.status ?? ''),
            message: toNullableString(event.message),
            estimatedReadyAt: toNullableString(event.estimatedReadyAt),
            createdAt: String(event.createdAt ?? ''),
          };
        })
      : [],
  };
}

function toNullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : value == null ? null : String(value);
}

function toNullableNumber(value: unknown): number | null {
  return value == null ? null : Number(value);
}

