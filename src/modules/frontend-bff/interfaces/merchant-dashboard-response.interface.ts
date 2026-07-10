import { Order } from '../../orders/entities/order.entity';
import { SurpriseBag } from '../../surprise-bags/entities/surprise-bag.entity';

export interface MerchantDashboardStoreSummary {
  id: string;
  storeName: string;
  logoUrl: string | null;
  isVerified: boolean;
  pickupStart: string;
  pickupEnd: string;
}

export interface MerchantDashboardMetrics {
  todayOrders: number;
  todayRevenue: string;
  activeBags: number;
  lowStockBags: number;
  averageRating: number;
  pickupQueue: number;
}

export interface MerchantDashboardResponse {
  store: MerchantDashboardStoreSummary;
  metrics: MerchantDashboardMetrics;
  lowStockBags: SurpriseBag[];
  pickupQueue: Order[];
}
