import { BadRequestException } from '@nestjs/common';
import {
  assertOrderStatusTransition,
  canTransitionOrderStatus,
} from '../src/modules/orders/order-state-machine';
import { OrderStatus } from '../src/modules/orders/entities/order.entity';

describe('order state machine', () => {
  it('allows only supported order lifecycle transitions', () => {
    expect(canTransitionOrderStatus(OrderStatus.PENDING, OrderStatus.PAID)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.PENDING, OrderStatus.CANCELLED)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.PAID, OrderStatus.CLAIMED)).toBe(true);
    expect(canTransitionOrderStatus(OrderStatus.PAID, OrderStatus.CANCELLED)).toBe(true);

    expect(canTransitionOrderStatus(OrderStatus.CLAIMED, OrderStatus.CANCELLED)).toBe(false);
    expect(canTransitionOrderStatus(OrderStatus.CANCELLED, OrderStatus.PAID)).toBe(false);
    expect(canTransitionOrderStatus(OrderStatus.PENDING, OrderStatus.CLAIMED)).toBe(false);
  });

  it('throws a localized bad request for invalid transitions', () => {
    expect(() =>
      assertOrderStatusTransition(
        OrderStatus.CLAIMED,
        OrderStatus.CANCELLED,
        'Order cannot move from claimed to cancelled',
      ),
    ).toThrow(new BadRequestException('Order cannot move from claimed to cancelled'));
  });
});
