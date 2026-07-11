import { ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { StoreStaffRole } from '../merchant-stores/entities/store-staff.entity';
import { StoreStaffService } from '../merchant-stores/store-staff.service';
import { NotificationGateway } from '../notifications/notification.gateway';
import { JobsService } from '../jobs/jobs.service';
import { Order, OrderStatus } from '../orders/entities/order.entity';
import { UserRole } from '../users/entities/user.entity';
import { UpdateOrderLogisticsDto } from './dto/update-order-logistics.dto';
import { OrderTrackingEvent, OrderTrackingStatus } from './entities/order-tracking-event.entity';
import { OrderTrackingResponse } from './interfaces/order-tracking-response.interface';

@Injectable()
export class LogisticsService {
  constructor(
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    @InjectRepository(OrderTrackingEvent)
    private readonly trackingEventsRepository: Repository<OrderTrackingEvent>,
    @Optional()
    private readonly storeStaffService?: StoreStaffService,
    @Optional()
    private readonly jobsService?: JobsService,
    @Optional()
    private readonly notificationGateway?: NotificationGateway,
  ) {}

  async getOrderTrackingForConsumer(user: AuthenticatedUser, orderId: string): Promise<OrderTrackingResponse> {
    const order = await this.ordersRepository.findOne({
      where: { id: orderId, consumerId: user.id },
      relations: { store: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return this.buildTrackingResponse(order);
  }

  async getOrderTrackingForStore(
    user: AuthenticatedUser,
    storeId: string,
    orderId: string,
    language: SupportedLanguage = 'en',
  ): Promise<OrderTrackingResponse> {
    await this.assertCanAccessStore(user, storeId, language);
    const order = await this.ordersRepository.findOne({
      where: { id: orderId, storeId },
      relations: { consumer: true, store: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return this.buildTrackingResponse(order);
  }

  async updateOrderTracking(
    user: AuthenticatedUser,
    storeId: string,
    orderId: string,
    dto: UpdateOrderLogisticsDto,
    language: SupportedLanguage = 'en',
  ): Promise<OrderTrackingResponse> {
    await this.assertCanAccessStore(user, storeId, language);
    const order = await this.ordersRepository.findOne({
      where: { id: orderId, storeId },
      relations: { store: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const event = this.trackingEventsRepository.create({
      orderId: order.id,
      actorUserId: user.id,
      status: dto.status ?? this.inferStatusFromOrder(order.status),
      message: dto.message ?? null,
      estimatedReadyAt: dto.estimatedReadyAt ? new Date(dto.estimatedReadyAt) : null,
      metadata: dto.metadata ?? null,
    });
    const savedEvent = await this.trackingEventsRepository.save(event);

    this.notificationGateway?.server
      ?.to(`user:${order.consumerId}`)
      .emit('order.tracking_updated', {
        orderId: order.id,
        storeId: order.storeId,
        status: savedEvent.status,
        message: savedEvent.message,
        estimatedReadyAt: savedEvent.estimatedReadyAt?.toISOString() ?? null,
        timestamp: savedEvent.createdAt.toISOString(),
      });

    return this.buildTrackingResponse(order);
  }

  async listStoreLiveQueue(
    user: AuthenticatedUser,
    storeId: string,
    language: SupportedLanguage = 'en',
  ): Promise<OrderTrackingResponse[]> {
    await this.assertCanAccessStore(user, storeId, language);
    const orders = await this.ordersRepository.find({
      where: [
        { storeId, status: OrderStatus.PAID },
        { storeId, status: OrderStatus.PENDING },
      ],
      relations: { consumer: true, store: true, bag: true },
      order: { createdAt: 'DESC' },
    });

    return Promise.all(orders.map((order) => this.buildTrackingResponse(order)));
  }

  async schedulePickupReminder(orderId: string, runAt: Date): Promise<void> {
    if (!this.jobsService) {
      return;
    }

    await this.jobsService.enqueue({
      type: 'orders.pickup_reminder',
      payload: { orderId },
      runAt: runAt.toISOString(),
      maxAttempts: 3,
      dedupeKey: `pickup-reminder:${orderId}`,
    });
  }

  private async buildTrackingResponse(order: Order): Promise<OrderTrackingResponse> {
    const timeline = await this.trackingEventsRepository.find({
      where: { orderId: order.id },
      relations: { actor: true },
      order: { createdAt: 'ASC' },
    });
    const latest = timeline.at(-1) ?? null;

    return {
      orderId: order.id,
      consumerId: order.consumerId,
      storeId: order.storeId,
      status: order.status,
      logisticsStatus: latest?.status ?? this.inferStatusFromOrder(order.status),
      estimatedReadyAt: latest?.estimatedReadyAt ?? null,
      latestMessage: latest?.message ?? null,
      timeline,
    };
  }

  private inferStatusFromOrder(orderStatus: OrderStatus): OrderTrackingStatus {
    switch (orderStatus) {
      case OrderStatus.PENDING:
        return OrderTrackingStatus.RESERVED;
      case OrderStatus.PAID:
        return OrderTrackingStatus.PAYMENT_CONFIRMED;
      case OrderStatus.CLAIMED:
        return OrderTrackingStatus.PICKED_UP;
      case OrderStatus.CANCELLED:
        return OrderTrackingStatus.CANCELLED;
      default:
        return OrderTrackingStatus.RESERVED;
    }
  }

  private async assertCanAccessStore(
    user: AuthenticatedUser,
    storeId: string,
    language: SupportedLanguage,
  ): Promise<void> {
    if ([UserRole.ADMIN, UserRole.SUPERADMIN].includes(user.role)) {
      return;
    }

    if (this.storeStaffService) {
      await this.storeStaffService.assertCanAccessStore(
        user,
        storeId,
        [StoreStaffRole.MANAGER, StoreStaffRole.CASHIER, StoreStaffRole.VIEWER],
        language,
      );
      return;
    }

    throw new ForbiddenException('You do not have access to this store');
  }
}
