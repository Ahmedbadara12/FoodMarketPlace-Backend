import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService, SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { NotificationsService } from '../notifications/notifications.service';
import { LogisticsService } from '../logistics/logistics.service';
import { Order, OrderStatus } from '../orders/entities/order.entity';
import { transitionOrderStatus } from '../orders/order-state-machine';
import { ConfirmPaymentDto } from './dto/confirm-payment.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { Payment, PaymentProvider, PaymentStatus } from './entities/payment.entity';
import { PaymobSession } from './paymob/interfaces/paymob-session.interface';
import { PaymobWebhookPayload } from './paymob/interfaces/paymob-webhook-payload.interface';
import { PaymobService } from './paymob/paymob.service';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentsRepository: Repository<Payment>,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    private readonly i18n: I18nService,
    @Optional()
    private readonly paymobService?: PaymobService,
    @Optional()
    private readonly notificationsService?: NotificationsService,
    @Optional()
    private readonly logisticsService?: LogisticsService,
  ) {}

  async createPayment(
    user: AuthenticatedUser,
    dto: CreatePaymentDto,
    language: SupportedLanguage = 'en',
  ): Promise<Payment> {
    const order = await this.ordersRepository.findOne({ where: { id: dto.orderId } });

    if (!order) {
      throw new NotFoundException(this.i18n.translate('order.notFound', language));
    }

    if (order.consumerId !== user.id) {
      throw new ForbiddenException(this.i18n.translate('payment.forbidden', language));
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(this.i18n.translate('payment.orderNotPayable', language));
    }

    const existingPayment = await this.paymentsRepository.findOne({
      where: { orderId: order.id },
    });

    if (existingPayment && existingPayment.status !== PaymentStatus.CANCELLED) {
      throw new BadRequestException(this.i18n.translate('payment.duplicate', language));
    }

    const payment = this.paymentsRepository.create({
      orderId: order.id,
      consumerId: user.id,
      provider: dto.provider,
      status: PaymentStatus.PENDING,
      amount: order.totalAmount,
      currency: 'EGP',
      metadata: null,
    });

    return this.paymentsRepository.save(payment);
  }

  async listMyPayments(user: AuthenticatedUser): Promise<Payment[]> {
    return this.paymentsRepository.find({
      where: { consumerId: user.id },
      relations: { order: true },
      order: { createdAt: 'DESC' },
    });
  }

  async confirmPayment(
    paymentId: string,
    dto: ConfirmPaymentDto,
    language: SupportedLanguage = 'en',
  ): Promise<Payment> {
    const payment = await this.paymentsRepository.findOne({
      where: { id: paymentId },
      relations: { order: true },
    });

    if (!payment) {
      throw new NotFoundException(this.i18n.translate('payment.notFound', language));
    }

    if (payment.status !== PaymentStatus.PENDING || payment.order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(this.i18n.translate('payment.notConfirmable', language));
    }

    const previousStatus = payment.order.status;
    payment.status = PaymentStatus.PAID;
    payment.providerReference = dto.providerReference ?? payment.providerReference;
    transitionOrderStatus(
      payment.order,
      OrderStatus.PAID,
      this.i18n.translate('payment.notConfirmable', language),
    );
    payment.order.expiresAt = null;

    await this.ordersRepository.save(payment.order);
    await this.schedulePickupReminder(payment.order.id);
    this.emitOrderStatusChanged(payment.order, previousStatus, 'Order paid and ready for pickup');

    return this.paymentsRepository.save(payment);
  }

  async createPaymobSession(
    user: AuthenticatedUser,
    paymentId: string,
    language: SupportedLanguage = 'en',
  ): Promise<PaymobSession> {
    const payment = await this.paymentsRepository.findOne({
      where: { id: paymentId },
      relations: { order: true },
    });

    if (!payment) {
      throw new NotFoundException(this.i18n.translate('payment.notFound', language));
    }

    if (payment.consumerId !== user.id && payment.order.consumerId !== user.id) {
      throw new ForbiddenException(this.i18n.translate('payment.forbidden', language));
    }

    if (payment.status !== PaymentStatus.PENDING || payment.order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(this.i18n.translate('payment.notConfirmable', language));
    }

    const session = await this.getPaymobService().createCheckoutSession(payment, payment.order);
    payment.provider = PaymentProvider.PAYMOB;
    payment.providerReference = String(session.paymobOrderId);
    payment.metadata = {
      ...(payment.metadata ?? {}),
      paymobOrderId: session.paymobOrderId,
      paymobIframeId: this.getPaymobIframeIdFromCheckoutUrl(session.checkoutUrl),
    };

    await this.paymentsRepository.save(payment);

    return session;
  }

  async handlePaymobWebhook(payload: PaymobWebhookPayload): Promise<{ success: true }> {
    const obj = payload.obj;

    if (!obj || !this.getPaymobService().verifyWebhookHmac(obj, payload.hmac)) {
      throw new UnauthorizedException('Invalid Paymob webhook signature');
    }

    const paymobOrderId = obj.order?.id;
    if (!paymobOrderId) {
      throw new BadRequestException('Missing Paymob order id');
    }

    const payment = await this.paymentsRepository.findOne({
      where: { providerReference: String(paymobOrderId) },
      relations: { order: true },
    });

    if (!payment) {
      throw new NotFoundException(this.i18n.translate('payment.notFound', 'en'));
    }

    if (obj.success === true || obj.success === 'true') {
      const previousStatus = payment.order.status;
      payment.status = PaymentStatus.PAID;
      payment.providerReference = String(obj.id ?? paymobOrderId);
      transitionOrderStatus(
        payment.order,
        OrderStatus.PAID,
        this.i18n.translate('payment.notConfirmable', 'en'),
      );
      payment.order.expiresAt = null;
      await this.ordersRepository.save(payment.order);
      await this.schedulePickupReminder(payment.order.id);
      this.emitOrderStatusChanged(payment.order, previousStatus, 'Order paid and ready for pickup');
    } else if (obj.pending === false || obj.pending === 'false') {
      payment.status = PaymentStatus.FAILED;
    }

    payment.metadata = {
      ...(payment.metadata ?? {}),
      paymobTransactionId: obj.id,
      paymobWebhook: obj,
    };
    await this.paymentsRepository.save(payment);

    return { success: true };
  }

  private getPaymobService(): PaymobService {
    if (!this.paymobService) {
      throw new BadRequestException('Paymob service is not available');
    }

    return this.paymobService;
  }

  private getPaymobIframeIdFromCheckoutUrl(checkoutUrl: string): string {
    return checkoutUrl.split('/iframes/')[1]?.split('?')[0] ?? '';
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

  private async schedulePickupReminder(orderId: string): Promise<void> {
    if (!this.logisticsService) {
      return;
    }

    const runAt = new Date(Date.now() + 20 * 60 * 1000);
    await this.logisticsService.schedulePickupReminder(orderId, runAt);
  }
}
