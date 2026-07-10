import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { I18nService } from '../src/common/i18n/i18n.service';
import { AuthenticatedUser } from '../src/modules/auth/interfaces/authenticated-user.interface';
import { CartItem } from '../src/modules/carts/entities/cart-item.entity';
import { Cart, CartStatus } from '../src/modules/carts/entities/cart.entity';
import { CartsService } from '../src/modules/carts/carts.service';
import { OrderStatus } from '../src/modules/orders/entities/order.entity';
import { Payment, PaymentProvider, PaymentStatus } from '../src/modules/payments/entities/payment.entity';
import { SurpriseBag, SurpriseBagStatus } from '../src/modules/surprise-bags/entities/surprise-bag.entity';
import { UserRole } from '../src/modules/users/entities/user.entity';

jest.mock('crypto', () => ({
  randomUUID: jest.fn(() => 'qr-secret-1'),
}));

describe('CartsService', () => {
  const consumer: AuthenticatedUser = {
    id: 'consumer-1',
    email: 'consumer@example.com',
    role: UserRole.CONSUMER,
  };

  let cartsRepository: {
    findOne: jest.Mock;
  };
  let itemsRepository: {
    findOne: jest.Mock;
    save: jest.Mock;
    delete: jest.Mock;
  };
  let dataSource: {
    transaction: jest.Mock;
  };
  let manager: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    remove: jest.Mock;
  };
  let service: CartsService;

  beforeEach(() => {
    cartsRepository = {
      findOne: jest.fn(),
    };
    itemsRepository = {
      findOne: jest.fn(),
      save: jest.fn(async (item) => item),
      delete: jest.fn(),
    };
    manager = {
      findOne: jest.fn(),
      create: jest.fn((entity, input) => ({ ...input })),
      save: jest.fn(async (entity) => {
        if ('cartId' in entity && !('id' in entity)) {
          return { ...entity, id: 'item-1' };
        }

        if ('qrCodeSecret' in entity && !('id' in entity)) {
          return { ...entity, id: `order-${entity.bagId}` };
        }

        if ('consumerId' in entity && 'status' in entity && !('id' in entity)) {
          return { ...entity, id: 'cart-1', items: [] };
        }

        return entity;
      }),
      remove: jest.fn(async (entity) => entity),
    };
    dataSource = {
      transaction: jest.fn((callback) => callback(manager as unknown as EntityManager)),
    };
    service = new CartsService(
      cartsRepository as unknown as Repository<Cart>,
      itemsRepository as unknown as Repository<CartItem>,
      dataSource as unknown as DataSource,
      new I18nService(),
    );
  });

  function activeBag(id = 'bag-1', storeId = 'store-1', quantity = 5): SurpriseBag {
    return {
      id,
      storeId,
      title: 'Evening bakery box',
      description: null,
      imageUrl: null,
      categoryId: 'category-1',
      itemId: null,
      originalPrice: '180.00',
      discountedPrice: '75.00',
      availableQuantity: quantity,
      status: SurpriseBagStatus.ACTIVE,
      createdAt: new Date('2026-07-10T10:00:00.000Z'),
      expirationTime: new Date('2030-07-10T22:00:00.000Z'),
      store: undefined as never,
      category: undefined as never,
      item: null,
      orders: [],
    };
  }

  function emptyCart(storeId: string | null = null): Cart {
    return {
      id: 'cart-1',
      consumerId: consumer.id,
      storeId,
      status: CartStatus.ACTIVE,
      createdAt: new Date('2026-07-10T10:00:00.000Z'),
      updatedAt: new Date('2026-07-10T10:00:00.000Z'),
      consumer: undefined as never,
      store: undefined as never,
      items: [],
    };
  }

  it('adds an active surprise bag to a single-store cart with a price snapshot', async () => {
    manager.findOne.mockResolvedValueOnce(activeBag()).mockResolvedValueOnce(null);

    await expect(
      service.addItem(
        consumer,
        { bagId: 'bag-1', quantity: 2 },
        'en',
        new Date('2026-07-10T12:00:00.000Z'),
      ),
    ).resolves.toMatchObject({
      storeId: 'store-1',
      items: [
        expect.objectContaining({
          bagId: 'bag-1',
          quantity: 2,
          unitPriceSnapshot: '75.00',
        }),
      ],
    });
  });

  it('rejects adding a bag from another store', async () => {
    const cart = emptyCart('store-1');
    manager.findOne.mockResolvedValueOnce(activeBag('bag-2', 'store-2')).mockResolvedValueOnce(cart);

    await expect(
      service.addItem(
        consumer,
        { bagId: 'bag-2', quantity: 1 },
        'ar',
        new Date('2026-07-10T12:00:00.000Z'),
      ),
    ).rejects.toThrow(new BadRequestException('السلة تحتوي على منتجات من متجر آخر'));
  });

  it('updates quantity on an owned cart item', async () => {
    const item = {
      id: 'item-1',
      cartId: 'cart-1',
      bagId: 'bag-1',
      quantity: 1,
      unitPriceSnapshot: '75.00',
      createdAt: new Date(),
      updatedAt: new Date(),
      cart: emptyCart('store-1'),
      bag: activeBag('bag-1', 'store-1', 4),
    };
    itemsRepository.findOne.mockResolvedValue(item);
    cartsRepository.findOne.mockResolvedValue({ ...item.cart, items: [item] });

    await expect(service.updateItem(consumer, 'item-1', { quantity: 3 }, 'en')).resolves.toMatchObject({
      items: [expect.objectContaining({ quantity: 3 })],
    });
  });

  it('checks out the cart into pending orders and payments, then clears it', async () => {
    const cart = emptyCart('store-1');
    const cartItems = [
      {
        id: 'item-1',
        cartId: 'cart-1',
        bagId: 'bag-1',
        quantity: 2,
        unitPriceSnapshot: '75.00',
        createdAt: new Date(),
        updatedAt: new Date(),
        cart,
        bag: activeBag('bag-1', 'store-1', 3),
      },
    ];
    cart.items = cartItems;
    manager.findOne.mockResolvedValueOnce(cart).mockResolvedValueOnce(activeBag('bag-1', 'store-1', 3));

    const result = await service.checkout(
      consumer,
      'en',
      new Date('2026-07-10T12:00:00.000Z'),
    );

    expect(result.orders).toEqual([
      expect.objectContaining({
        consumerId: consumer.id,
        bagId: 'bag-1',
        storeId: 'store-1',
        quantity: 2,
        totalAmount: '150.00',
        status: OrderStatus.PENDING,
        expiresAt: new Date('2026-07-10T12:15:00.000Z'),
      }),
    ]);
    expect(manager.create).toHaveBeenCalledWith(
      Payment,
      expect.objectContaining({
        provider: PaymentProvider.MANUAL,
        status: PaymentStatus.PENDING,
        amount: '150.00',
      }),
    );
    expect(manager.remove).toHaveBeenCalledWith(cartItems);
    expect(result.cart.items).toEqual([]);
  });

  it('rejects checkout for an empty cart', async () => {
    manager.findOne.mockResolvedValue(emptyCart('store-1'));

    await expect(service.checkout(consumer, 'en')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('returns not found when updating a missing cart item', async () => {
    itemsRepository.findOne.mockResolvedValue(null);

    await expect(service.updateItem(consumer, 'missing-item', { quantity: 1 }, 'en')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
