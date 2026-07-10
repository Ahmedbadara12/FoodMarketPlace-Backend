import { SupportedLanguage } from '../../../common/i18n/i18n.service';

export type InsightSeverity = 'info' | 'warning';

export interface StoreAnalyticsTotals {
  orders: number;
  paid: number;
  claimed: number;
  cancelled: number;
  grossRevenue: string;
  averageOrderValue: string;
  itemsSold: number;
}

export interface StoreAnalyticsRanking {
  category?: string;
  title?: string;
  orders: number;
  revenue: string;
  quantity: number;
}

export interface StoreAnalyticsInsight {
  type: 'top_category' | 'top_bag' | 'cancellations' | 'no_orders';
  severity: InsightSeverity;
  message: string;
}

export interface StoreAnalyticsResponse {
  storeId: string;
  totals: StoreAnalyticsTotals;
  topCategories: StoreAnalyticsRanking[];
  topBags: StoreAnalyticsRanking[];
  insights: StoreAnalyticsInsight[];
}

export interface AiAssistantResponse {
  provider: 'free_rules';
  language: SupportedLanguage;
  answer: string;
  suggestions: string[];
  analytics: StoreAnalyticsResponse;
}
