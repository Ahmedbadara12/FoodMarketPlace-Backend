import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { DataSource, Repository } from 'typeorm';
import { I18nService, SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { Payment, PaymentProvider, PaymentStatus } from '../payments/entities/payment.entity';
import { SurpriseBag, SurpriseBagStatus } from '../surprise-bags/entities/surprise-bag.entity';
import { UserRole } from '../users/entities/user.entity';
import { ClaimOrderDto } from './dto/claim-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order, OrderStatus } from './entities/order.entity';
import { transitionOrderStatus } from './order-state-machine';

const ORDER_RESERVATION_MINUTES = 15;

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    private readonly dataSource: DataSource,
    private readonly i18n: I18nService,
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

  async claimOrder(
    user: AuthenticatedUser,
    orderId: string,
    dto: ClaimOrderDto,
    language: SupportedLanguage = 'en',
  ): Promise<Order> {
    const order = await this.ordersRepository.findOne({
      where: { id: orderId },
      relations: { store: true },
    });

    if (!order) {
      throw new NotFoundException(this.i18n.translate('order.notFound', language));
    }

    this.assertCanClaimOrder(user, order.store, language);

    if (order.qrCodeSecret !== dto.qrCodeSecret) {
      throw new BadRequestException(this.i18n.translate('order.invalidQr', language));
    }

    transitionOrderStatus(
      order,
      OrderStatus.CLAIMED,
      this.i18n.translate('order.notClaimable', language),
    );

    return this.ordersRepository.save(order);
  }

  private assertCanClaimOrder(
    user: AuthenticatedUser,
    store: MerchantStore,
    language: SupportedLanguage,
  ): void {
    if ([UserRole.ADMIN, UserRole.SUPERADMIN].includes(user.role)) {
      return;
    }

    if (store.userId !== user.id) {
      throw new ForbiddenException(this.i18n.translate('order.forbiddenClaim', language));
    }
  }

  private calculateTotalAmount(unitPrice: string, quantity: number): string {
    return (Number(unitPrice) * quantity).toFixed(2);
  }

  private calculateExpiresAt(now: Date): Date {
    return new Date(now.getTime() + ORDER_RESERVATION_MINUTES * 60 * 1000);
  }
}
