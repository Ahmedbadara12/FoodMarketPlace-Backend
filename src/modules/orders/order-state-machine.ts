import { BadRequestException } from '@nestjs/common';
import { OrderStatus } from './entities/order.entity';

const allowedTransitions: ReadonlyMap<OrderStatus, readonly OrderStatus[]> = new Map([
  [OrderStatus.PENDING, [OrderStatus.PAID, OrderStatus.CANCELLED]],
  [OrderStatus.PAID, [OrderStatus.CLAIMED, OrderStatus.CANCELLED]],
  [OrderStatus.CLAIMED, []],
  [OrderStatus.CANCELLED, []],
]);

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return allowedTransitions.get(from)?.includes(to) ?? false;
}

export function assertOrderStatusTransition(
  from: OrderStatus,
  to: OrderStatus,
  message: string,
): void {
  if (!canTransitionOrderStatus(from, to)) {
    throw new BadRequestException(message);
  }
}

export function transitionOrderStatus<T extends { status: OrderStatus }>(
  order: T,
  to: OrderStatus,
  message: string,
): T {
  assertOrderStatusTransition(order.status, to, message);
  order.status = to;

  return order;
}
