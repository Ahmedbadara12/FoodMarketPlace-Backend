import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { MerchantStore } from '../src/modules/merchant-stores/entities/merchant-store.entity';
import { Order, OrderStatus } from '../src/modules/orders/entities/order.entity';
import { StoreAnalyticsService } from '../src/modules/ai/store-analytics.service';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('StoreAnalyticsService', () => {
  let storesRepository: { findOne: jest.Mock };
  let ordersRepository: { find: jest.Mock };
  let service: StoreAnalyticsService;

  beforeEach(() => {
    storesRepository = { findOne: jest.fn() };
    ordersRepository = { find: jest.fn() };
    service = new StoreAnalyticsService(
      storesRepository as unknown as Repository<MerchantStore>,
      ordersRepository as unknown as Repository<Order>,
    );
  });

  it('computes free merchant analytics and practical insights from store orders', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: 'merchant-1' });
    ordersRepository.find.mockResolvedValue([
      {
        id: 'order-1',
        status: OrderStatus.PAID,
        quantity: 2,
        totalAmount: '120.00',
        bag: { title: 'Bakery rescue', category: { name: 'Bakery & Pastries' } },
      },
      {
        id: 'order-2',
        status: OrderStatus.CLAIMED,
        quantity: 1,
        totalAmount: '80.00',
        bag: { title: 'Bakery rescue', category: { name: 'Bakery & Pastries' } },
      },
      {
        id: 'order-3',
        status: OrderStatus.CANCELLED,
        quantity: 1,
        totalAmount: '50.00',
        bag: { title: 'Dessert box', category: { name: 'Desserts & Drinks' } },
      },
    ]);

    await expect(
      service.getStoreAnalytics(
        { id: 'merchant-1', email: 'merchant@example.com', role: UserRole.MERCHANT },
        'store-1',
        'en',
      ),
    ).resolves.toEqual({
      storeId: 'store-1',
      totals: {
        orders: 3,
        paid: 1,
        claimed: 1,
        cancelled: 1,
        grossRevenue: '200.00',
        averageOrderValue: '100.00',
        itemsSold: 3,
      },
      topCategories: [{ category: 'Bakery & Pastries', orders: 2, revenue: '200.00', quantity: 3 }],
      topBags: [{ title: 'Bakery rescue', orders: 2, revenue: '200.00', quantity: 3 }],
      insights: expect.arrayContaining([
        expect.objectContaining({ type: 'top_category', severity: 'info' }),
        expect.objectContaining({ type: 'cancellations', severity: 'warning' }),
      ]),
    });
  });

  it('blocks merchants from reading analytics for stores they do not own', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: 'merchant-2' });

    await expect(
      service.getStoreAnalytics(
        { id: 'merchant-1', email: 'merchant@example.com', role: UserRole.MERCHANT },
        'store-1',
        'en',
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('returns not found for missing stores', async () => {
    storesRepository.findOne.mockResolvedValue(null);

    await expect(
      service.getStoreAnalytics(
        { id: 'admin-1', email: 'admin@example.com', role: UserRole.ADMIN },
        'missing-store',
        'en',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
