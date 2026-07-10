import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { DataSource, Repository } from 'typeorm';
import { I18nService, SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { StoreStaffRole } from '../merchant-stores/entities/store-staff.entity';
import { StoreStaffService } from '../merchant-stores/store-staff.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Payment, PaymentProvider, PaymentStatus } from '../payments/entities/payment.entity';
import { SurpriseBag, SurpriseBagStatus } from '../surprise-bags/entities/surprise-bag.entity';
import { UserRole } from '../users/entities/user.entity';
import { ClaimOrderDto } from './dto/claim-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { ListStoreOrdersQueryDto } from './dto/list-store-orders-query.dto';
import { Order, OrderStatus } from './entities/order.entity';
import { transitionOrderStatus } from './order-state-machine';

const ORDER_RESERVATION_MINUTES = 15;

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    @InjectRepository(Payment)
    private readonly paymentsRepository: Repository<Payment>,
    private readonly dataSource: DataSource,
    private readonly i18n: I18nService,
    @Optional()
    private readonly storeStaffService?: StoreStaffService,
    @Optional()
    private readonly notificationsService?: NotificationsService,
  ) {}

  async createOrder(
    user: AuthenticatedUser,
    dto: CreateOrderDto,
    language: SupportedLanguage = 'en',
    now = new Date(),
  ): Promise<Order> {
    return this.dataSource.transaction(async (manager) => {
      const bag = await manager.findOne(SurpriseBag, {
        where: { id: dto.bagId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!bag) {
        throw new NotFoundException(this.i18n.translate('bag.notFound', language));
      }

      if (bag.status !== SurpriseBagStatus.ACTIVE || bag.expirationTime <= now) {
        throw new BadRequestException(this.i18n.translate('bag.unavailable', language));
      }

      if (bag.availableQuantity < dto.quantity) {
        throw new BadRequestException(this.i18n.translate('order.quantityUnavailable', language));
      }

      bag.availableQuantity -= dto.quantity;

      if (bag.availableQuantity === 0) {
        bag.status = SurpriseBagStatus.SOLD_OUT;
      }

      await manager.save(bag);

      const order = manager.create(Order, {
        consumerId: user.id,
        bagId: bag.id,
        storeId: bag.storeId,
        quantity: dto.quantity,
        totalAmount: this.calculateTotalAmount(bag.discountedPrice, dto.quantity),
        status: OrderStatus.PENDING,
        qrCodeSecret: randomUUID(),
        expiresAt: this.calculateExpiresAt(now),
      });

      const savedOrder = await manager.save(order);
      const payment = manager.create(Payment, {
        orderId: savedOrder.id,
        consumerId: user.id,
        provider: PaymentProvider.MANUAL,
        status: PaymentStatus.PENDING,
        amount: savedOrder.totalAmount,
        currency: 'EGP',
        metadata: null,
      });

      savedOrder.payment = await manager.save(payment);

      return savedOrder;
    });
  }

  async listMyOrders(user: AuthenticatedUser): Promise<Order[]> {
    return this.ordersRepository.find({
      where: { consumerId: user.id },
      relations: { bag: true, store: true },
      order: { createdAt: 'DESC' },
    });
  }

  async listStoreOrders(
    user: AuthenticatedUser,
    storeId: string,
    query: ListStoreOrdersQueryDto = {},
    language: SupportedLanguage = 'en',
  ): Promise<Order[]> {
    await this.assertCanAccessStoreOrders(user, storeId, language);

    return this.ordersRepository.find({
      where: {
        storeId,
        ...(query.status ? { status: query.status } : {}),
      },
      relations: { bag: true, consumer: true, payment: true },
      order: { createdAt: 'DESC' },
    });
  }

  async claimOrder(
    user: AuthenticatedUser,
    orderId: string,
    dto: ClaimOrderDto,
    language: SupportedLanguage = 'en',
    now = new Date(),
  ): Promise<Order> {
    const order = await this.ordersRepository.findOne({
      where: { id: orderId },
      relations: { store: true },
    });

    if (!order) {
      throw new NotFoundException(this.i18n.translate('order.notFound', language));
    }

    await this.assertCanClaimOrder(user, order.store, language);

    if (order.qrCodeSecret !== dto.qrCodeSecret) {
      throw new BadRequestException(this.i18n.translate('order.invalidQr', language));
    }

    this.assertWithinPickupWindow(order.store, now, language);

    const previousStatus = order.status;
    transitionOrderStatus(
      order,
      OrderStatus.CLAIMED,
      this.i18n.translate('order.notClaimable', language),
    );

    const savedOrder = await this.ordersRepository.save(order);
    this.emitOrderStatusChanged(savedOrder, previousStatus, 'Order claimed successfully');

    return savedOrder;
  }

  async cancelStoreOrder(
    user: AuthenticatedUser,
    orderId: string,
    language: SupportedLanguage = 'en',
  ): Promise<Order> {
    const order = await this.ordersRepository.findOne({
      where: { id: orderId },
      relations: { store: true, payment: true },
    });

    if (!order) {
      throw new NotFoundException(this.i18n.translate('order.notFound', language));
    }

    await this.assertCanAccessStoreOrders(user, order.storeId, language);

    const previousStatus = order.status;
    transitionOrderStatus(
      order,
      OrderStatus.CANCELLED,
      this.i18n.translate('order.notCancellable', language),
    );

    const savedOrder = await this.ordersRepository.save(order);
    await this.syncCancelledOrderPayment(order);
    this.emitOrderStatusChanged(savedOrder, previousStatus, 'Order cancelled');

    return savedOrder;
  }

  private emitOrderStatusChanged(order: Order, previousStatus: OrderStatus, message: string): void {
    this.notificationsService?.emitOrderStatusChanged({
      orderId: order.id,
      consumerId: order.consumerId,
      previousStatus,
      status: order.status,
      message,
      timestamp: new Date().toISOString(),
    });
  }

  private async syncCancelledOrderPayment(order: Order): Promise<void> {
    if (!order.payment) {
      return;
    }

    if (order.payment.status === PaymentStatus.PAID) {
      order.payment.status = PaymentStatus.REFUNDED;
      await this.paymentsRepository.save(order.payment);
      return;
    }

    if (order.payment.status === PaymentStatus.PENDING) {
      order.payment.status = PaymentStatus.CANCELLED;
      await this.paymentsRepository.save(order.payment);
    }
  }

  private async assertCanClaimOrder(
    user: AuthenticatedUser,
    store: MerchantStore,
    language: SupportedLanguage,
  ): Promise<void> {
    if ([UserRole.ADMIN, UserRole.SUPERADMIN].includes(user.role)) {
      return;
    }

    if (store.userId === user.id) {
      return;
    }

    if (this.storeStaffService) {
      await this.storeStaffService.assertCanAccessStore(
        user,
        store.id,
        [StoreStaffRole.MANAGER, StoreStaffRole.CASHIER],
        language,
      );
      return;
    }

    throw new ForbiddenException(this.i18n.translate('order.forbiddenClaim', language));
  }

  private async assertCanAccessStoreOrders(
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
        [StoreStaffRole.MANAGER, StoreStaffRole.CASHIER],
        language,
      );
      return;
    }

    throw new ForbiddenException(this.i18n.translate('order.forbiddenClaim', language));
  }

  private assertWithinPickupWindow(
    store: Pick<MerchantStore, 'pickupStart' | 'pickupEnd'>,
    now: Date,
    language: SupportedLanguage,
  ): void {
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const startMinutes = this.parsePickupTime(store.pickupStart);
    const endMinutes = this.parsePickupTime(store.pickupEnd);
    const isWithinWindow = startMinutes <= endMinutes
      ? currentMinutes >= startMinutes && currentMinutes <= endMinutes
      : currentMinutes >= startMinutes || currentMinutes <= endMinutes;

    if (!isWithinWindow) {
      throw new BadRequestException(this.i18n.translate('order.pickupWindowClosed', language));
    }
  }

  private parsePickupTime(value: string): number {
    const [hours, minutes] = value.split(':').map(Number);

    return hours * 60 + minutes;
  }

  private calculateTotalAmount(unitPrice: string, quantity: number): string {
    return (Number(unitPrice) * quantity).toFixed(2);
  }

  private calculateExpiresAt(now: Date): Date {
    return new Date(now.getTime() + ORDER_RESERVATION_MINUTES * 60 * 1000);
  }
}
