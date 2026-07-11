import { OrderTrackingEvent } from '../entities/order-tracking-event.entity';

export interface OrderTrackingResponse {
  orderId: string;
  consumerId: string;
  storeId: string;
  status: string;
  logisticsStatus: string | null;
  estimatedReadyAt: Date | null;
  latestMessage: string | null;
  timeline: OrderTrackingEvent[];
}
