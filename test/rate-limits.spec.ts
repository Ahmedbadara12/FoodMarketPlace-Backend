import 'reflect-metadata';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AppModule } from '../src/app.module';
import { AdminController } from '../src/modules/admin/admin.controller';
import { AuthController } from '../src/modules/auth/auth.controller';
import { DiscoveryController } from '../src/modules/discovery/discovery.controller';
import { OrdersController } from '../src/modules/orders/orders.controller';
import { PaymentsController } from '../src/modules/payments/payments.controller';
import { RbacController } from '../src/modules/rbac/rbac.controller';
import { UploadsController } from '../src/modules/uploads/uploads.controller';
import { UsersController } from '../src/modules/users/users.controller';

const LIMIT_METADATA_KEY = 'THROTTLER:LIMITdefault';
const TTL_METADATA_KEY = 'THROTTLER:TTLdefault';

const method = <T extends object>(controller: new (...args: never[]) => T, methodName: keyof T): object =>
  controller.prototype[methodName] as object;

const expectRateLimit = (target: object, limit: number, ttl: number): void => {
  expect(Reflect.getMetadata(LIMIT_METADATA_KEY, target)).toBe(limit);
  expect(Reflect.getMetadata(TTL_METADATA_KEY, target)).toBe(ttl);
};

describe('rate limit policy', () => {
  it('enforces throttling globally through the Nest guard', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AppModule) as unknown[];

    expect(providers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          provide: APP_GUARD,
          useClass: ThrottlerGuard,
        }),
      ]),
    );
  });

  it('protects authentication endpoints with strict limits', () => {
    expectRateLimit(method(AuthController, 'register'), 5, 60_000);
    expectRateLimit(method(AuthController, 'login'), 5, 60_000);
    expectRateLimit(method(AuthController, 'forgotPassword'), 3, 600_000);
    expectRateLimit(method(AuthController, 'resetPassword'), 3, 600_000);
  });

  it('protects high-traffic public and file endpoints', () => {
    expectRateLimit(method(DiscoveryController, 'findNearbyBags'), 60, 60_000);
    expectRateLimit(method(DiscoveryController, 'findNearbyBagsByDistance'), 60, 60_000);
    expectRateLimit(method(UploadsController, 'uploadImage'), 10, 60_000);
  });

  it('protects order and payment write flows', () => {
    expectRateLimit(method(OrdersController, 'createOrder'), 20, 60_000);
    expectRateLimit(method(PaymentsController, 'createPayment'), 20, 60_000);
    expectRateLimit(method(PaymentsController, 'createPaymobSession'), 20, 60_000);
    expectRateLimit(method(PaymentsController, 'confirmPayment'), 20, 60_000);
  });

  it('protects admin, RBAC, and user management surfaces', () => {
    expectRateLimit(AdminController, 30, 60_000);
    expectRateLimit(RbacController, 30, 60_000);
    expectRateLimit(UsersController, 30, 60_000);
  });
});
