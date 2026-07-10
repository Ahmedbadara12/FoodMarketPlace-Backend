import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService, SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { Order, OrderStatus } from '../orders/entities/order.entity';
import { ConfirmPaymentDto } from './dto/confirm-payment.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { Payment, PaymentStatus } from './entities/payment.entity';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentsRepository: Repository<Payment>,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    private readonly i18n: I18nService,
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

    payment.status = PaymentStatus.PAID;
    payment.providerReference = dto.providerReference ?? payment.providerReference;
    payment.order.status = OrderStatus.PAID;

    await this.ordersRepository.save(payment.order);

    return this.paymentsRepository.save(payment);
  }
}
