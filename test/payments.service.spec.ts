import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { I18nService } from '../src/common/i18n/i18n.service';
import { Order, OrderStatus } from '../src/modules/orders/entities/order.entity';
import {
  Payment,
  PaymentProvider,
  PaymentStatus,
} from '../src/modules/payments/entities/payment.entity';
import { PaymentsService } from '../src/modules/payments/payments.service';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('PaymentsService', () => {
  const consumer = {
    id: 'consumer-1',
    email: 'consumer@example.com',
    role: UserRole.CONSUMER,
  };

  let paymentsRepository: {
    create: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    save: jest.Mock;
  };
  let ordersRepository: {
    findOne: jest.Mock;
    save: jest.Mock;
  };
  let service: PaymentsService;

  beforeEach(() => {
    paymentsRepository = {
      create: jest.fn((input) => ({ ...input })),
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(async (payment) => payment),
    };
    ordersRepository = {
      findOne: jest.fn(),
      save: jest.fn(async (order) => order),
    };
    service = new PaymentsService(
      paymentsRepository as unknown as Repository<Payment>,
      ordersRepository as unknown as Repository<Order>,
      new I18nService(),
    );
  });

  it('creates a pending payment for the authenticated consumer order', async () => {
    ordersRepository.findOne.mockResolvedValue({
      id: 'order-1',
      consumerId: consumer.id,
      totalAmount: '150.00',
      status: OrderStatus.PENDING,
    });
    paymentsRepository.findOne.mockResolvedValue(null);

    await expect(
      service.createPayment(
        consumer,
        { orderId: 'order-1', provider: PaymentProvider.MANUAL },
        'en',
      ),
    ).resolves.toMatchObject({
      orderId: 'order-1',
      consumerId: consumer.id,
      provider: PaymentProvider.MANUAL,
      status: PaymentStatus.PENDING,
      amount: '150.00',
      currency: 'EGP',
    });
  });

  it('rejects payment creation for another consumer order', async () => {
    ordersRepository.findOne.mockResolvedValue({
      id: 'order-1',
      consumerId: 'other-consumer',
      totalAmount: '150.00',
      status: OrderStatus.PENDING,
    });

    await expect(
      service.createPayment(
        consumer,
        { orderId: 'order-1', provider: PaymentProvider.MANUAL },
        'en',
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects duplicate active payments for an order', async () => {
    ordersRepository.findOne.mockResolvedValue({
      id: 'order-1',
      consumerId: consumer.id,
      totalAmount: '150.00',
      status: OrderStatus.PENDING,
    });
    paymentsRepository.findOne.mockResolvedValue({
      id: 'payment-1',
      status: PaymentStatus.PENDING,
    });

    await expect(
      service.createPayment(
        consumer,
        { orderId: 'order-1', provider: PaymentProvider.MANUAL },
        'ar',
      ),
    ).rejects.toThrow(new BadRequestException('يوجد دفع نشط بالفعل لهذا الطلب'));
  });

  it('confirms a pending payment and marks its order paid', async () => {
    const order = {
      id: 'order-1',
      status: OrderStatus.PENDING,
      expiresAt: new Date('2026-07-10T12:15:00.000Z'),
    };
    const payment = {
      id: 'payment-1',
      status: PaymentStatus.PENDING,
      providerReference: null,
      order,
    };
    paymentsRepository.findOne.mockResolvedValue(payment);

    await expect(
      service.confirmPayment(
        'payment-1',
        { providerReference: 'paymob-transaction-1' },
        'en',
      ),
    ).resolves.toMatchObject({
      status: PaymentStatus.PAID,
      providerReference: 'paymob-transaction-1',
      order: { status: OrderStatus.PAID, expiresAt: null },
    });
    expect(ordersRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ status: OrderStatus.PAID, expiresAt: null }),
    );
  });

  it('rejects confirming missing or non-pending payments', async () => {
    paymentsRepository.findOne.mockResolvedValueOnce(null);

    await expect(service.confirmPayment('missing-payment', {}, 'en')).rejects.toBeInstanceOf(
      NotFoundException,
    );

    paymentsRepository.findOne.mockResolvedValueOnce({
      id: 'payment-1',
      status: PaymentStatus.PAID,
      order: { id: 'order-1', status: OrderStatus.PAID },
    });

    await expect(service.confirmPayment('payment-1', {}, 'en')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
