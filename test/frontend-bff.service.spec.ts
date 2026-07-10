import { Repository } from 'typeorm';
import { FrontendBffService } from '../src/modules/frontend-bff/frontend-bff.service';
import { Category } from '../src/modules/categories/entities/category.entity';
import { DiscoveryResult } from '../src/modules/discovery/interfaces/discovery-result.interface';
import { DiscoveryService } from '../src/modules/discovery/discovery.service';
import { MerchantStore } from '../src/modules/merchant-stores/entities/merchant-store.entity';
import { MerchantStoresService } from '../src/modules/merchant-stores/merchant-stores.service';
import { Order, OrderStatus } from '../src/modules/orders/entities/order.entity';
import { Review } from '../src/modules/reviews/entities/review.entity';
import { SurpriseBag, SurpriseBagStatus } from '../src/modules/surprise-bags/entities/surprise-bag.entity';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('FrontendBffService', () => {
  const store = {
    id: 'store-1',
    userId: 'merchant-1',
    storeName: 'Zamalek Bakery',
    logoUrl: '/uploads/logo.png',
    latitude: 30.0444,
    longitude: 31.2357,
    address: '26 July St, Zamalek',
    pickupStart: '18:00',
    pickupEnd: '21:00',
    isVerified: true,
  } as MerchantStore;

  let discoveryService: { findNearbyBags: jest.Mock<Promise<DiscoveryResult[]>> };
  let merchantStoresService: { getStoreForOwner: jest.Mock<Promise<MerchantStore>> };
  let categoriesRepository: { find: jest.Mock<Promise<Category[]>> };
  let bagsRepository: {
    find: jest.Mock<Promise<SurpriseBag[]>>;
    count: jest.Mock<Promise<number>>;
  };
  let ordersRepository: { find: jest.Mock<Promise<Order[]>> };
  let reviewsRepository: { find: jest.Mock<Promise<Review[]>> };
  let service: FrontendBffService;

  beforeEach(() => {
    discoveryService = {
      findNearbyBags: jest.fn().mockResolvedValue([
        {
          distanceKm: 1.25,
          bag: {
            id: 'bag-1',
            storeId: store.id,
            store,
            title: 'Evening bakery box',
            discountedPrice: '55.00',
            originalPrice: '120.00',
            availableQuantity: 4,
            status: SurpriseBagStatus.ACTIVE,
            expirationTime: new Date('2026-07-11T20:00:00.000Z'),
            category: { id: 'cat-1', name: 'Bakery & Pastries', storeId: store.id },
          } as SurpriseBag,
        },
      ]),
    };
    merchantStoresService = {
      getStoreForOwner: jest.fn().mockResolvedValue(store),
    };
    categoriesRepository = {
      find: jest.fn().mockResolvedValue([{ id: 'cat-1', name: 'Bakery & Pastries', storeId: store.id } as Category]),
    };
    bagsRepository = {
      find: jest.fn().mockResolvedValue([
        {
          id: 'bag-1',
          title: 'Evening bakery box',
          availableQuantity: 4,
          status: SurpriseBagStatus.ACTIVE,
          expirationTime: new Date('2026-07-11T20:00:00.000Z'),
          category: { id: 'cat-1', name: 'Bakery & Pastries' },
        } as SurpriseBag,
        {
          id: 'bag-2',
          title: 'Low stock dessert box',
          availableQuantity: 1,
          status: SurpriseBagStatus.ACTIVE,
          expirationTime: new Date('2026-07-11T19:00:00.000Z'),
          category: { id: 'cat-2', name: 'Desserts & Drinks' },
        } as SurpriseBag,
      ]),
      count: jest.fn().mockResolvedValue(2),
    };
    ordersRepository = {
      find: jest.fn().mockResolvedValue([
        { id: 'order-1', status: OrderStatus.PAID, quantity: 2, totalAmount: '110.00' } as Order,
        { id: 'order-2', status: OrderStatus.CLAIMED, quantity: 1, totalAmount: '55.00' } as Order,
      ]),
    };
    reviewsRepository = {
      find: jest.fn().mockResolvedValue([{ rating: 5 } as Review, { rating: 4 } as Review]),
    };
    service = new FrontendBffService(
      discoveryService as unknown as DiscoveryService,
      merchantStoresService as unknown as MerchantStoresService,
      categoriesRepository as unknown as Repository<Category>,
      bagsRepository as unknown as Repository<SurpriseBag>,
      ordersRepository as unknown as Repository<Order>,
      reviewsRepository as unknown as Repository<Review>,
    );
  });

  it('builds a mobile home payload from nearby discovery results and active categories', async () => {
    await expect(service.getMobileHome({ lat: 30.0444, lng: 31.2357, radiusKm: 5 })).resolves.toEqual({
      categories: [{ id: 'cat-1', name: 'Bakery & Pastries', storeId: store.id }],
      featuredBags: [
        expect.objectContaining({
          bag: expect.objectContaining({ id: 'bag-1' }),
          distanceKm: 1.25,
        }),
      ],
      nearbyStores: [
        {
          id: store.id,
          storeName: store.storeName,
          logoUrl: store.logoUrl,
          latitude: store.latitude,
          longitude: store.longitude,
          address: store.address,
          pickupStart: store.pickupStart,
          pickupEnd: store.pickupEnd,
          distanceKm: 1.25,
          activeBagCount: 1,
        },
      ],
    });

    expect(discoveryService.findNearbyBags).toHaveBeenCalledWith({
      lat: 30.0444,
      lng: 31.2357,
      radiusKm: 5,
      limit: 20,
    });
    expect(categoriesRepository.find).toHaveBeenCalledWith({
      where: { storeId: expect.objectContaining({ _value: [store.id] }) },
      order: { name: 'ASC' },
    });
  });

  it('builds a merchant dashboard summary for an owned store', async () => {
    const user = { id: 'merchant-1', email: 'merchant@example.com', role: UserRole.MERCHANT };

    await expect(service.getMerchantDashboardSummary(user, store.id, 'en')).resolves.toEqual({
      store: {
        id: store.id,
        storeName: store.storeName,
        logoUrl: store.logoUrl,
        isVerified: true,
        pickupStart: store.pickupStart,
        pickupEnd: store.pickupEnd,
      },
      metrics: {
        todayOrders: 2,
        todayRevenue: '165.00',
        activeBags: 2,
        lowStockBags: 1,
        averageRating: 4.5,
        pickupQueue: 1,
      },
      lowStockBags: [expect.objectContaining({ id: 'bag-2', availableQuantity: 1 })],
      pickupQueue: [expect.objectContaining({ id: 'order-1', status: OrderStatus.PAID })],
    });

    expect(merchantStoresService.getStoreForOwner).toHaveBeenCalledWith(store.id, user, 'en');
  });
});
