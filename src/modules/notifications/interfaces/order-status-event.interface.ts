import { OrderStatus } from '../../orders/entities/order.entity';

export interface OrderStatusEvent {
  orderId: string;
  consumerId: string;
  previousStatus: OrderStatus;
  status: OrderStatus;
  message: string;
  timestamp: string;
}
