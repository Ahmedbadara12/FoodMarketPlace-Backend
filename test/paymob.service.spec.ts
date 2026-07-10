import { BadRequestException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { I18nService } from '../src/common/i18n/i18n.service';
import { Order, OrderStatus } from '../src/modules/orders/entities/order.entity';
import { Payment, PaymentProvider, PaymentStatus } from '../src/modules/payments/entities/payment.entity';
import { PaymobService } from '../src/modules/payments/paymob/paymob.service';
import { PaymentsService } from '../src/modules/payments/payments.service';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('Paymob payment flow', () => {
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
  let configService: jest.Mocked<Pick<ConfigService, 'get'>>;
  let fetchMock: jest.Mock;
  let paymobService: PaymobService;
  let paymentsService: PaymentsService;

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
    configService = {
      get: jest.fn((key: string) => {
        const values: Record<string, string> = {
          PAYMOB_API_KEY: 'api-key',
          PAYMOB_INTEGRATION_ID: '123456',
          PAYMOB_IFRAME_ID: '78910',
          PAYMOB_HMAC_SECRET: 'hmac-secret',
          PAYMOB_ACCEPT_BASE_URL: 'https://accept.paymob.com',
        };

        return values[key];
      }),
    };
    fetchMock = jest.fn();
    paymobService = new PaymobService(configService as unknown as ConfigService, fetchMock);
    paymentsService = new PaymentsService(
      paymentsRepository as unknown as Repository<Payment>,
      ordersRepository as unknown as Repository<Order>,
      new I18nService(),
      paymobService,
    );
  });

  it('creates a Paymob checkout session for the owner of a pending payment', async () => {
    const order = {
      id: 'order-1',
      consumerId: consumer.id,
      status: OrderStatus.PENDING,
      totalAmount: '150.00',
    };
    const payment = {
      id: 'payment-1',
      status: PaymentStatus.PENDING,
      provider: PaymentProvider.MANUAL,
      providerReference: null,
      amount: '150.00',
      metadata: null,
      order,
    };
    paymentsRepository.findOne.mockResolvedValue(payment);
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ token: 'auth-token' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 987654 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ token: 'payment-key' }),
      });

    await expect(paymentsService.createPaymobSession(consumer, 'payment-1', 'en')).resolves.toEqual({
      checkoutUrl: 'https://accept.paymob.com/api/acceptance/iframes/78910?payment_token=payment-key',
      paymentKey: 'payment-key',
      paymobOrderId: 987654,
    });
    expect(payment).toMatchObject({
      provider: PaymentProvider.PAYMOB,
      providerReference: '987654',
      metadata: {
        paymobOrderId: 987654,
        paymobIframeId: '78910',
      },
    });
    expect(paymentsRepository.save).toHaveBeenCalledWith(payment);
  });

  it('rejects Paymob session creation when credentials are missing', async () => {
    configService.get.mockReturnValue(undefined);
    paymentsRepository.findOne.mockResolvedValue({
      id: 'payment-1',
      status: PaymentStatus.PENDING,
      provider: PaymentProvider.MANUAL,
      amount: '150.00',
      order: { id: 'order-1', consumerId: consumer.id, status: OrderStatus.PENDING },
    });

    await expect(paymentsService.createPaymobSession(consumer, 'payment-1', 'en')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('rejects a Paymob webhook with invalid HMAC', async () => {
    await expect(
      paymentsService.handlePaymobWebhook({
        hmac: 'bad-hmac',
        obj: {
          id: 444,
          order: { id: 987654 },
          success: true,
          pending: false,
          amount_cents: 15000,
        },
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('marks payment and order paid for a valid successful Paymob webhook', async () => {
    const webhook = {
      obj: {
        amount_cents: 15000,
        created_at: '2026-07-10T15:00:00.000Z',
        currency: 'EGP',
        error_occured: false,
        has_parent_transaction: false,
        id: 444,
        integration_id: 123456,
        is_3d_secure: true,
        is_auth: false,
        is_capture: false,
        is_refunded: false,
        is_standalone_payment: true,
        is_voided: false,
        order: { id: 987654 },
        owner: 1,
        pending: false,
        source_data: { pan: '2346', sub_type: 'MasterCard', type: 'card' },
        success: true,
      },
      hmac: '',
    };
    webhook.hmac = paymobService.computeWebhookHmac(webhook.obj);
    const order = { id: 'order-1', status: OrderStatus.PENDING };
    const payment = {
      id: 'payment-1',
      status: PaymentStatus.PENDING,
      providerReference: '987654',
      metadata: { paymobOrderId: 987654 },
      order,
    };
    paymentsRepository.findOne.mockResolvedValue(payment);

    await expect(paymentsService.handlePaymobWebhook(webhook)).resolves.toEqual({ success: true });

    expect(payment).toMatchObject({
      status: PaymentStatus.PAID,
      providerReference: '444',
      order: { status: OrderStatus.PAID, expiresAt: null },
    });
    expect(ordersRepository.save).toHaveBeenCalledWith(order);
    expect(paymentsRepository.save).toHaveBeenCalledWith(payment);
  });

  it('marks payment failed when a valid Paymob webhook reports failure', async () => {
    const webhook = {
      obj: {
        id: 445,
        order: { id: 987654 },
        success: false,
        pending: false,
        amount_cents: 15000,
      },
      hmac: '',
    };
    webhook.hmac = paymobService.computeWebhookHmac(webhook.obj);
    const payment = {
      id: 'payment-1',
      status: PaymentStatus.PENDING,
      providerReference: '987654',
      metadata: { paymobOrderId: 987654 },
      order: { id: 'order-1', status: OrderStatus.PENDING },
    };
    paymentsRepository.findOne.mockResolvedValue(payment);

    await expect(paymentsService.handlePaymobWebhook(webhook)).resolves.toEqual({ success: true });

    expect(payment.status).toBe(PaymentStatus.FAILED);
    expect(ordersRepository.save).not.toHaveBeenCalled();
  });
});
