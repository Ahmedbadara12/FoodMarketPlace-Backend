import { DataSource, EntityManager } from 'typeorm';
import { Order, OrderStatus } from '../src/modules/orders/entities/order.entity';
import { OrdersExpirationService } from '../src/modules/orders/orders-expiration.service';
import { PaymentStatus } from '../src/modules/payments/entities/payment.entity';
import { SurpriseBagStatus } from '../src/modules/surprise-bags/entities/surprise-bag.entity';

describe('OrdersExpirationService', () => {
  let manager: {
    find: jest.Mock;
    findOne: jest.Mock;
    save: jest.Mock;
  };
  let dataSource: {
    transaction: jest.Mock;
  };
  let service: OrdersExpirationService;

  beforeEach(() => {
    manager = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(async (entity) => entity),
    };
    dataSource = {
      transaction: jest.fn((callback) => callback(manager as unknown as EntityManager)),
    };
    service = new OrdersExpirationService(dataSource as unknown as DataSource);
  });

  it('cancels expired pending orders, cancels payment, and restores bag quantity', async () => {
    const order = {
      id: 'order-1',
      bagId: 'bag-1',
      quantity: 2,
      status: OrderStatus.PENDING,
      expiresAt: new Date('2026-07-10T12:00:00.000Z'),
      payment: {
        id: 'payment-1',
        status: PaymentStatus.PENDING,
      },
    } as unknown as Order;
    const bag = {
      id: 'bag-1',
      availableQuantity: 0,
      status: SurpriseBagStatus.SOLD_OUT,
      expirationTime: new Date('2026-07-10T18:00:00.000Z'),
    };

    manager.find.mockResolvedValue([order]);
    manager.findOne.mockResolvedValue(bag);

    await expect(service.expirePendingOrders(new Date('2026-07-10T12:05:00.000Z'))).resolves.toBe(1);

    expect(bag).toMatchObject({
      availableQuantity: 2,
      status: SurpriseBagStatus.ACTIVE,
    });
    expect(order).toMatchObject({
      status: OrderStatus.CANCELLED,
      payment: { status: PaymentStatus.CANCELLED },
    });
    expect(manager.save).toHaveBeenCalledWith(bag);
    expect(manager.save).toHaveBeenCalledWith(order.payment);
    expect(manager.save).toHaveBeenCalledWith(order);
  });

  it('does not reactivate restored bags that are already expired', async () => {
    const order = {
      id: 'order-1',
      bagId: 'bag-1',
      quantity: 1,
      status: OrderStatus.PENDING,
      expiresAt: new Date('2026-07-10T12:00:00.000Z'),
      payment: null,
    } as unknown as Order;
    const bag = {
      id: 'bag-1',
      availableQuantity: 0,
      status: SurpriseBagStatus.SOLD_OUT,
      expirationTime: new Date('2026-07-10T12:01:00.000Z'),
    };

    manager.find.mockResolvedValue([order]);
    manager.findOne.mockResolvedValue(bag);

    await service.expirePendingOrders(new Date('2026-07-10T12:05:00.000Z'));

    expect(bag).toMatchObject({
      availableQuantity: 1,
      status: SurpriseBagStatus.SOLD_OUT,
    });
  });

  it('expires active bags that passed their expiration time', async () => {
    const bag = {
      id: 'bag-1',
      status: SurpriseBagStatus.ACTIVE,
      expirationTime: new Date('2026-07-10T12:00:00.000Z'),
    };

    manager.find.mockResolvedValue([bag]);

    await expect(service.expireActiveBags(new Date('2026-07-10T12:05:00.000Z'))).resolves.toBe(1);

    expect(bag.status).toBe(SurpriseBagStatus.EXPIRED);
    expect(manager.save).toHaveBeenCalledWith(bag);
  });

  it('runs the five-minute expiration sweep for orders and bags', async () => {
    jest.spyOn(service, 'expirePendingOrders').mockResolvedValue(2);
    jest.spyOn(service, 'expireActiveBags').mockResolvedValue(3);

    await expect(service.runExpirationSweep()).resolves.toEqual({
      expiredOrders: 2,
      expiredBags: 3,
    });
  });
});
