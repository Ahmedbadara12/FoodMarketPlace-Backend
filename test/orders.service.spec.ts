import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { I18nService } from '../src/common/i18n/i18n.service';
import { AuthenticatedUser } from '../src/modules/auth/interfaces/authenticated-user.interface';
import { MerchantStore } from '../src/modules/merchant-stores/entities/merchant-store.entity';
import { StoreStaffRole } from '../src/modules/merchant-stores/entities/store-staff.entity';
import { StoreStaffService } from '../src/modules/merchant-stores/store-staff.service';
import { Order, OrderStatus } from '../src/modules/orders/entities/order.entity';
import { OrdersService } from '../src/modules/orders/orders.service';
import {
  Payment,
  PaymentProvider,
  PaymentStatus,
} from '../src/modules/payments/entities/payment.entity';
import {
  SurpriseBag,
  SurpriseBagStatus,
} from '../src/modules/surprise-bags/entities/surprise-bag.entity';
import { UserRole } from '../src/modules/users/entities/user.entity';

jest.mock('crypto', () => ({
  randomUUID: jest.fn(() => 'qr-secret-1'),
}));

describe('OrdersService', () => {
  const consumer: AuthenticatedUser = {
    id: 'consumer-1',
    email: 'consumer@example.com',
    role: UserRole.CONSUMER,
  };
  const merchant: AuthenticatedUser = {
    id: 'merchant-1',
    email: 'merchant@example.com',
    role: UserRole.MERCHANT,
  };
  const superadmin: AuthenticatedUser = {
    id: 'superadmin-1',
    email: 'superadmin@example.com',
    role: UserRole.SUPERADMIN,
  };

  let ordersRepository: {
    find: jest.Mock;
    findOne: jest.Mock;
    save: jest.Mock;
  };
  let paymentsRepository: {
    save: jest.Mock;
  };
  let storeStaffService: {
    assertCanAccessStore: jest.Mock;
  };
  let dataSource: {
    transaction: jest.Mock;
  };
  let manager: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };
  let service: OrdersService;

  beforeEach(() => {
    ordersRepository = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
    };
    paymentsRepository = {
      save: jest.fn(),
    };
    storeStaffService = {
      assertCanAccessStore: jest.fn(),
    };
    manager = {
      findOne: jest.fn(),
      create: jest.fn((entity, input) => ({ ...input })),
      save: jest.fn(async (entity) => {
        if ('bagId' in entity && !('id' in entity)) {
          return { ...entity, id: 'order-1' };
        }

        return entity;
      }),
    };
    dataSource = {
      transaction: jest.fn((callback) => callback(manager as unknown as EntityManager)),
    };
    service = new OrdersService(
      ordersRepository as unknown as Repository<Order>,
      paymentsRepository as unknown as Repository<Payment>,
      dataSource as unknown as DataSource,
      new I18nService(),
      storeStaffService as unknown as StoreStaffService,
    );
  });

  function activeBag(quantity = 3): SurpriseBag {
    return {
      id: 'bag-1',
      storeId: 'store-1',
      title: 'Lunch rescue box',
      description: null,
      imageUrl: null,
      categoryId: 'category-1',
      itemId: null,
      originalPrice: '200.00',
      discountedPrice: '75.00',
      availableQuantity: quantity,
      status: SurpriseBagStatus.ACTIVE,
      expirationTime: new Date('2026-07-10T21:00:00.000Z'),
      createdAt: new Date('2026-07-10T10:00:00.000Z'),
      orders: [],
      store: {} as MerchantStore,
      category: undefined as never,
      item: null,
    };
  }

  it('creates a pending order and payment, decrements quantity, and generates a QR secret', async () => {
    manager.findOne.mockResolvedValue(activeBag(3));

    const order = await service.createOrder(
      consumer,
      { bagId: 'bag-1', quantity: 2 },
      'en',
      new Date('2026-07-10T12:00:00.000Z'),
    );

    expect(order).toMatchObject({
      consumerId: 'consumer-1',
      bagId: 'bag-1',
      storeId: 'store-1',
      quantity: 2,
      totalAmount: '150.00',
      status: OrderStatus.PENDING,
      qrCodeSecret: 'qr-secret-1',
      expiresAt: new Date('2026-07-10T12:15:00.000Z'),
    });
    expect(manager.save).toHaveBeenCalledWith(expect.objectContaining({ availableQuantity: 1 }));
    expect(manager.create).toHaveBeenCalledWith(
      Payment,
      expect.objectContaining({
        orderId: 'order-1',
        consumerId: 'consumer-1',
        provider: PaymentProvider.MANUAL,
        status: PaymentStatus.PENDING,
        amount: '150.00',
        currency: 'EGP',
      }),
    );
  });

  it('marks a bag sold out when the last quantity is ordered', async () => {
    manager.findOne.mockResolvedValue(activeBag(2));

    await service.createOrder(
      consumer,
      { bagId: 'bag-1', quantity: 2 },
      'en',
      new Date('2026-07-10T12:00:00.000Z'),
    );

    expect(manager.save).toHaveBeenCalledWith(
      expect.objectContaining({
        availableQuantity: 0,
        status: SurpriseBagStatus.SOLD_OUT,
      }),
    );
  });

  it('returns Arabic errors for insufficient quantity', async () => {
    manager.findOne.mockResolvedValue(activeBag(1));

    await expect(
      service.createOrder(
        consumer,
        { bagId: 'bag-1', quantity: 2 },
        'ar',
        new Date('2026-07-10T12:00:00.000Z'),
      ),
    ).rejects.toThrow(new BadRequestException('الكمية المطلوبة غير متاحة'));
  });

  it('lists store orders for merchant queue after checking store access', async () => {
    ordersRepository.find.mockResolvedValue([{ id: 'order-1', status: OrderStatus.PAID }]);

    await expect(service.listStoreOrders(merchant, 'store-1', { status: OrderStatus.PAID }, 'en')).resolves.toEqual([
      { id: 'order-1', status: OrderStatus.PAID },
    ]);
    expect(storeStaffService.assertCanAccessStore).toHaveBeenCalledWith(
      merchant,
      'store-1',
      [StoreStaffRole.MANAGER, StoreStaffRole.CASHIER],
      'en',
    );
    expect(ordersRepository.find).toHaveBeenCalledWith({
      where: { storeId: 'store-1', status: OrderStatus.PAID },
      relations: { bag: true, consumer: true, payment: true },
      order: { createdAt: 'DESC' },
    });
  });

  it('claims a paid order when the merchant owns the store, QR secret matches, and pickup window is open', async () => {
    ordersRepository.findOne.mockResolvedValue({
      id: 'order-1',
      status: OrderStatus.PAID,
      qrCodeSecret: 'secret',
      store: { userId: merchant.id, pickupStart: '18:00', pickupEnd: '21:00' },
    });
    ordersRepository.save.mockImplementation(async (order) => order as Order);

    await expect(
      service.claimOrder(merchant, 'order-1', { qrCodeSecret: 'secret' }, 'en', new Date('2026-07-10T18:30:00')),
    ).resolves.toMatchObject({ status: OrderStatus.CLAIMED });
  });

  it('rejects claiming a paid order outside the pickup window', async () => {
    ordersRepository.findOne.mockResolvedValue({
      id: 'order-1',
      status: OrderStatus.PAID,
      qrCodeSecret: 'secret',
      store: { userId: merchant.id, pickupStart: '18:00', pickupEnd: '21:00' },
    });

    await expect(
      service.claimOrder(merchant, 'order-1', { qrCodeSecret: 'secret' }, 'en', new Date('2026-07-10T16:30:00')),
    ).rejects.toThrow(new BadRequestException('Order can only be claimed during the store pickup window'));
    expect(ordersRepository.save).not.toHaveBeenCalled();
  });

  it('allows superadmin to claim a paid order for any store', async () => {
    ordersRepository.findOne.mockResolvedValue({
      id: 'order-1',
      status: OrderStatus.PAID,
      qrCodeSecret: 'secret',
      store: { userId: 'merchant-1', pickupStart: '18:00', pickupEnd: '21:00' },
    });
    ordersRepository.save.mockImplementation(async (order) => order as Order);

    await expect(
      service.claimOrder(superadmin, 'order-1', { qrCodeSecret: 'secret' }, 'en', new Date('2026-07-10T18:30:00')),
    ).resolves.toMatchObject({ status: OrderStatus.CLAIMED });
  });

  it('rejects direct claim transitions from pending to claimed', async () => {
    ordersRepository.findOne.mockResolvedValue({
      id: 'order-1',
      status: OrderStatus.PENDING,
      qrCodeSecret: 'secret',
      store: { userId: merchant.id, pickupStart: '18:00', pickupEnd: '21:00' },
    });

    await expect(
      service.claimOrder(merchant, 'order-1', { qrCodeSecret: 'secret' }, 'en', new Date('2026-07-10T18:30:00')),
    ).rejects.toThrow(new BadRequestException('Order cannot be claimed'));
    expect(ordersRepository.save).not.toHaveBeenCalled();
  });

  it('rejects claiming another merchant order', async () => {
    ordersRepository.findOne.mockResolvedValue({
      id: 'order-1',
      status: OrderStatus.PAID,
      qrCodeSecret: 'secret',
      store: { userId: 'other-merchant' },
    });
    storeStaffService.assertCanAccessStore.mockRejectedValue(new ForbiddenException('You do not have access to this store'));

    await expect(
      service.claimOrder(merchant, 'order-1', { qrCodeSecret: 'secret' }, 'en'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('records a refund when cancelling a paid store order', async () => {
    ordersRepository.findOne.mockResolvedValueOnce({
      id: 'order-1',
      status: OrderStatus.PAID,
      storeId: 'store-1',
      store: { id: 'store-1', userId: merchant.id },
      payment: { id: 'payment-1', status: PaymentStatus.PAID },
    });
    ordersRepository.save.mockImplementation(async (order) => order as Order);
    paymentsRepository.save.mockImplementation(async (payment) => payment as Payment);

    await expect(service.cancelStoreOrder(merchant, 'order-1', 'en')).resolves.toMatchObject({
      status: OrderStatus.CANCELLED,
    });
    expect(paymentsRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'payment-1', status: PaymentStatus.REFUNDED }),
    );
  });

  it('cancels a pending payment when cancelling a pending store order', async () => {
    ordersRepository.findOne.mockResolvedValueOnce({
      id: 'order-1',
      status: OrderStatus.PENDING,
      storeId: 'store-1',
      store: { id: 'store-1', userId: merchant.id },
      payment: { id: 'payment-1', status: PaymentStatus.PENDING },
    });
    ordersRepository.save.mockImplementation(async (order) => order as Order);
    paymentsRepository.save.mockImplementation(async (payment) => payment as Payment);

    await expect(service.cancelStoreOrder(merchant, 'order-1', 'en')).resolves.toMatchObject({
      status: OrderStatus.CANCELLED,
    });
    expect(paymentsRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'payment-1', status: PaymentStatus.CANCELLED }),
    );
  });

  it('blocks claimed order cancellation without changing payment state', async () => {
    ordersRepository.findOne.mockResolvedValueOnce({
      id: 'order-2',
      status: OrderStatus.CLAIMED,
      storeId: 'store-1',
      store: { id: 'store-1', userId: merchant.id },
      payment: { id: 'payment-1', status: PaymentStatus.PAID },
    });

    await expect(service.cancelStoreOrder(merchant, 'order-2', 'en')).rejects.toThrow(
      new BadRequestException('Order cannot be cancelled'),
    );
    expect(paymentsRepository.save).not.toHaveBeenCalled();
  });

  it('returns not found for missing orders', async () => {
    ordersRepository.findOne.mockResolvedValue(null);

    await expect(
      service.claimOrder(merchant, 'missing-order', { qrCodeSecret: 'secret' }, 'en'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
