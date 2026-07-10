import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DataSource, LessThanOrEqual } from 'typeorm';
import { PaymentStatus } from '../payments/entities/payment.entity';
import { SurpriseBag, SurpriseBagStatus } from '../surprise-bags/entities/surprise-bag.entity';
import { Order, OrderStatus } from './entities/order.entity';
import { transitionOrderStatus } from './order-state-machine';

const EXPIRATION_SWEEP_INTERVAL_MS = 60_000;

@Injectable()
export class OrdersExpirationService implements OnModuleInit, OnModuleDestroy {
  private interval: NodeJS.Timeout | null = null;

  constructor(private readonly dataSource: DataSource) {}

  onModuleInit(): void {
    this.interval = setInterval(() => {
      void this.expirePendingOrders().catch(() => undefined);
    }, EXPIRATION_SWEEP_INTERVAL_MS);
    this.interval.unref?.();
  }

  onModuleDestroy(): void {
    if (this.interval) {
      clearInterval(this.interval);
    }
  }

  async expirePendingOrders(now = new Date()): Promise<number> {
    return this.dataSource.transaction(async (manager) => {
      const expiredOrders = await manager.find(Order, {
        where: {
          status: OrderStatus.PENDING,
          expiresAt: LessThanOrEqual(now),
        },
        relations: { payment: true },
      });

      for (const order of expiredOrders) {
        const bag = await manager.findOne(SurpriseBag, {
          where: { id: order.bagId },
          lock: { mode: 'pessimistic_write' },
        });

        if (bag) {
          bag.availableQuantity += order.quantity;

          if (bag.status === SurpriseBagStatus.SOLD_OUT && bag.expirationTime > now) {
            bag.status = SurpriseBagStatus.ACTIVE;
          }

          await manager.save(bag);
        }

        if (order.payment && order.payment.status === PaymentStatus.PENDING) {
          order.payment.status = PaymentStatus.CANCELLED;
          await manager.save(order.payment);
        }

        transitionOrderStatus(order, OrderStatus.CANCELLED, 'Order cannot be cancelled');
        await manager.save(order);
      }

      return expiredOrders.length;
    });
  }
}
