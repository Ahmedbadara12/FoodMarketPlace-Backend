import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobRegistryService } from '../../jobs/job-registry.service';
import { JobHandler } from '../../jobs/interfaces/job-handler.interface';
import { NotificationCategory, NotificationChannel, NotificationDeliveryStatus } from '../../notifications/entities/notification-record.entity';
import { NotificationsService } from '../../notifications/notifications.service';
import { Order, OrderStatus } from '../../orders/entities/order.entity';

@Injectable()
export class PickupReminderJobHandler implements JobHandler, OnModuleInit {
  readonly type = 'orders.pickup_reminder';
  private readonly logger = new Logger(PickupReminderJobHandler.name);

  constructor(
    private readonly registry: JobRegistryService,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    private readonly notificationsService: NotificationsService,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async handle(payload: Record<string, unknown>): Promise<void> {
    const orderId = typeof payload.orderId === 'string' ? payload.orderId : null;

    if (!orderId) {
      throw new Error('Pickup reminder job missing orderId');
    }

    const order = await this.ordersRepository.findOne({
      where: { id: orderId },
      relations: { store: true, bag: true },
    });

    if (!order) {
      this.logger.warn(`Skipping pickup reminder for missing order ${orderId}`);
      return;
    }

    if (order.status !== OrderStatus.PAID) {
      this.logger.log(`Skipping pickup reminder for order ${orderId} in status ${order.status}`);
      return;
    }

    await this.notificationsService.createNotificationRecord({
      userId: order.consumerId,
      channel: NotificationChannel.IN_APP,
      category: NotificationCategory.PICKUP,
      deliveryStatus: NotificationDeliveryStatus.DELIVERED,
      title: 'Pickup reminder',
      body: `Your order from ${order.store.storeName} is waiting for pickup.`,
      deepLink: `/orders/${order.id}`,
      templateKey: 'orders.pickup_reminder',
      metadata: {
        orderId: order.id,
        storeId: order.storeId,
        bagTitle: order.bag?.title ?? null,
      },
    });
  }
}
