import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DataSource, LessThanOrEqual } from 'typeorm';
import { PaymentStatus } from '../payments/entities/payment.entity';
import { SurpriseBag, SurpriseBagStatus } from '../surprise-bags/entities/surprise-bag.entity';
import { Order, OrderStatus } from './entities/order.entity';
import { transitionOrderStatus } from './order-state-machine';

@Injectable()
export class OrdersExpirationService {
  constructor(private readonly dataSource: DataSource) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async runExpirationSweep(): Promise<{ expiredOrders: number; expiredBags: number }> {
    const now = new Date();

    const [expiredOrders, expiredBags] = await Promise.all([
      this.expirePendingOrders(now),
      this.expireActiveBags(now),
    ]);

    return { expiredOrders, expiredBags };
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

  async expireActiveBags(now = new Date()): Promise<number> {
    return this.dataSource.transaction(async (manager) => {
      const expiredBags = await manager.find(SurpriseBag, {
        where: {
          status: SurpriseBagStatus.ACTIVE,
          expirationTime: LessThanOrEqual(now),
        },
      });

      for (const bag of expiredBags) {
        bag.status = SurpriseBagStatus.EXPIRED;
        await manager.save(bag);
      }

      return expiredBags.length;
    });
  }
}
