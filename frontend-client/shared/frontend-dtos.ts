export type LanguageCode = 'en' | 'ar';

export interface UiListState<T> {
  items: T[];
  totalItems?: number;
  page?: number;
  limit?: number;
}

export interface StatusBadgeDto {
  value: string;
  tone: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
  label: string;
}

export interface MonitoringOverviewDto {
  apiStatus: string;
  uptimeSeconds: number;
  databaseStatus: string;
  databaseLatencyMs: number | null;
  redisStatus: string;
  redisLatencyMs: number | null;
  pendingJobs: number;
  failedJobs: number;
  failedNotifications: number;
  failedPayments: number;
  openSupportTickets: number;
  activeIncidents: number;
}

export interface JobQueueItemDto {
  id: string;
  type: string;
  status: string;
  attempts: number;
  maxAttempts: number;
  runAt: string;
  lastError: string | null;
}

export interface SupportTicketListItemDto {
  id: string;
  subject: string;
  issueType: string;
  status: string;
  priority: string;
  channel: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupportMessageDto {
  id: string;
  authorUserId: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface SupportTicketDetailDto extends SupportTicketListItemDto {
  requesterUserId: string;
  assignedAdminUserId: string | null;
  storeId: string | null;
  orderId: string | null;
  description: string;
  messages: SupportMessageDto[];
}

export interface LoyaltyHomeDto {
  accountId: string;
  pointsBalance: number;
  tier: string;
  referralCode: string | null;
  nextTier: string | null;
}

export interface LoyaltyEventDto {
  id: string;
  type: string;
  points: number;
  description: string;
  createdAt: string;
}

export interface ReferralDto {
  id: string;
  referralCode: string;
  status: string;
  rewardPoints: number;
  createdAt: string;
}

export interface MerchantPayoutOverviewDto {
  currentBalance: string;
  pendingPayouts: string;
  lastPayoutAmount: string | null;
  lastPayoutAt: string | null;
}

export interface MerchantPayoutHistoryItemDto {
  id: string;
  storeId: string;
  amount: string;
  currency: string;
  status: string;
  payoutFrequency: string;
  destinationMasked: string | null;
  createdAt: string;
}

export interface MerchantLedgerEntryDto {
  id: string;
  storeId: string;
  type: string;
  amount: string;
  currency: string;
  description: string;
  createdAt: string;
}

export interface NotificationInboxItemDto {
  id: string;
  title: string;
  body: string;
  category: string;
  channel: string;
  isRead: boolean;
  createdAt: string;
  deepLink: string | null;
}

export interface NotificationPreferencesDto {
  orderUpdatesPush: boolean;
  pickupRemindersPush: boolean;
  supportRepliesPush: boolean;
  rewardActivityPush: boolean;
  referralUpdatesPush: boolean;
  promotionsPush: boolean;
  orderUpdatesSms: boolean;
  supportRepliesSms: boolean;
  promotionsSms: boolean;
  orderUpdatesEmail: boolean;
  supportRepliesEmail: boolean;
  promotionsEmail: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
}

export interface OrderTrackingEventDto {
  id: string;
  status: string;
  message: string | null;
  estimatedReadyAt: string | null;
  createdAt: string;
}

export interface OrderTrackingDto {
  orderId: string;
  consumerId: string;
  storeId: string;
  orderStatus: string;
  logisticsStatus: string | null;
  estimatedReadyAt: string | null;
  latestMessage: string | null;
  timeline: OrderTrackingEventDto[];
}

