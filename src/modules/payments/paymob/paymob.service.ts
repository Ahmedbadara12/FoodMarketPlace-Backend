import { Inject, Injectable, Optional, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import { Order } from '../../orders/entities/order.entity';
import { Payment } from '../entities/payment.entity';
import { PaymobSession } from './interfaces/paymob-session.interface';
import { PaymobWebhookObject } from './interfaces/paymob-webhook-payload.interface';

type FetchLike = typeof fetch;
export const PAYMOB_FETCH = 'PAYMOB_FETCH';

interface PaymobConfig {
  apiKey: string;
  integrationId: string;
  iframeId: string;
  hmacSecret: string;
  baseUrl: string;
}

const WEBHOOK_HMAC_FIELDS: Array<(obj: PaymobWebhookObject) => unknown> = [
  (obj) => obj.amount_cents,
  (obj) => obj.created_at,
  (obj) => obj.currency,
  (obj) => obj.error_occured,
  (obj) => obj.has_parent_transaction,
  (obj) => obj.id,
  (obj) => obj.integration_id,
  (obj) => obj.is_3d_secure,
  (obj) => obj.is_auth,
  (obj) => obj.is_capture,
  (obj) => obj.is_refunded,
  (obj) => obj.is_standalone_payment,
  (obj) => obj.is_voided,
  (obj) => obj.order?.id,
  (obj) => obj.owner,
  (obj) => obj.pending,
  (obj) => obj.source_data?.pan,
  (obj) => obj.source_data?.sub_type,
  (obj) => obj.source_data?.type,
  (obj) => obj.success,
];

@Injectable()
export class PaymobService {
  private readonly fetcher: FetchLike;

  constructor(
    private readonly configService: ConfigService,
    @Optional()
    @Inject(PAYMOB_FETCH)
    fetcher?: FetchLike,
  ) {
    this.fetcher = fetcher ?? fetch;
  }

  async createCheckoutSession(payment: Payment, order: Order): Promise<PaymobSession> {
    const config = this.getConfig();
    const authToken = await this.requestAuthToken(config);
    const paymobOrderId = await this.createPaymobOrder(config, authToken, payment, order);
    const paymentKey = await this.createPaymentKey(config, authToken, paymobOrderId, payment, order);

    return {
      checkoutUrl: `${config.baseUrl}/api/acceptance/iframes/${config.iframeId}?payment_token=${paymentKey}`,
      paymentKey,
      paymobOrderId,
    };
  }

  verifyWebhookHmac(obj: PaymobWebhookObject, hmac: string | undefined): boolean {
    if (!hmac) {
      return false;
    }

    const expected = this.computeWebhookHmac(obj);
    const expectedBuffer = Buffer.from(expected, 'hex');
    const receivedBuffer = Buffer.from(hmac, 'hex');

    return expectedBuffer.length === receivedBuffer.length && timingSafeEqual(expectedBuffer, receivedBuffer);
  }

  computeWebhookHmac(obj: PaymobWebhookObject): string {
    const config = this.getConfig();
    const message = WEBHOOK_HMAC_FIELDS.map((readField) => this.toPaymobString(readField(obj))).join('');

    return createHmac('sha512', config.hmacSecret).update(message).digest('hex');
  }

  private async requestAuthToken(config: PaymobConfig): Promise<string> {
    const response = await this.postJson<{ token?: string }>(`${config.baseUrl}/api/auth/tokens`, {
      api_key: config.apiKey,
    });

    if (!response.token) {
      throw new ServiceUnavailableException('Paymob did not return an auth token');
    }

    return response.token;
  }

  private async createPaymobOrder(
    config: PaymobConfig,
    authToken: string,
    payment: Payment,
    order: Order,
  ): Promise<number> {
    const response = await this.postJson<{ id?: number }>(`${config.baseUrl}/api/ecommerce/orders`, {
      auth_token: authToken,
      delivery_needed: false,
      amount_cents: this.toAmountCents(payment.amount),
      currency: payment.currency,
      merchant_order_id: order.id,
      items: [],
    });

    if (!response.id) {
      throw new ServiceUnavailableException('Paymob did not return an order id');
    }

    return response.id;
  }

  private async createPaymentKey(
    config: PaymobConfig,
    authToken: string,
    paymobOrderId: number,
    payment: Payment,
    order: Order,
  ): Promise<string> {
    const response = await this.postJson<{ token?: string }>(`${config.baseUrl}/api/acceptance/payment_keys`, {
      auth_token: authToken,
      amount_cents: this.toAmountCents(payment.amount),
      expiration: 900,
      order_id: paymobOrderId,
      billing_data: {
        apartment: 'NA',
        email: 'customer@foodrescue.eg',
        floor: 'NA',
        first_name: 'Food',
        street: 'NA',
        building: 'NA',
        phone_number: 'NA',
        shipping_method: 'NA',
        postal_code: 'NA',
        city: 'Cairo',
        country: 'EG',
        last_name: 'Rescue',
        state: 'Cairo',
      },
      currency: payment.currency,
      integration_id: Number(config.integrationId),
      lock_order_when_paid: true,
      merchant_order_id: order.id,
    });

    if (!response.token) {
      throw new ServiceUnavailableException('Paymob did not return a payment key');
    }

    return response.token;
  }

  private async postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
    const response = await this.fetcher(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new ServiceUnavailableException('Paymob request failed');
    }

    return response.json() as Promise<T>;
  }

  private getConfig(): PaymobConfig {
    const apiKey = this.configService.get<string>('PAYMOB_API_KEY');
    const integrationId = this.configService.get<string>('PAYMOB_INTEGRATION_ID');
    const iframeId = this.configService.get<string>('PAYMOB_IFRAME_ID');
    const hmacSecret = this.configService.get<string>('PAYMOB_HMAC_SECRET');
    const baseUrl = this.configService.get<string>('PAYMOB_ACCEPT_BASE_URL') ?? 'https://accept.paymob.com';

    if (!apiKey || !integrationId || !iframeId || !hmacSecret) {
      throw new ServiceUnavailableException('Paymob is not configured');
    }

    return {
      apiKey,
      integrationId,
      iframeId,
      hmacSecret,
      baseUrl: baseUrl.replace(/\/$/, ''),
    };
  }

  private toAmountCents(amount: string): number {
    return Math.round(Number(amount) * 100);
  }

  private toPaymobString(value: unknown): string {
    if (value === undefined || value === null) {
      return '';
    }

    if (typeof value === 'boolean') {
      return value ? 'true' : 'false';
    }

    return String(value);
  }
}
