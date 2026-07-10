import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { I18nService } from '../src/common/i18n/i18n.service';
import { AuthenticatedUser } from '../src/modules/auth/interfaces/authenticated-user.interface';
import { MerchantStore } from '../src/modules/merchant-stores/entities/merchant-store.entity';
import { MerchantStoresService } from '../src/modules/merchant-stores/merchant-stores.service';
import { Order } from '../src/modules/orders/entities/order.entity';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('MerchantStoresService', () => {
  const merchant: AuthenticatedUser = {
    id: 'merchant-1',
    email: 'merchant@example.com',
    role: UserRole.MERCHANT,
  };

  let repository: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
  };
  let ordersRepository: {
    count: jest.Mock;
  };
  let service: MerchantStoresService;

  beforeEach(() => {
    repository = {
      create: jest.fn((input) => input as MerchantStore),
      save: jest.fn(),
      findOne: jest.fn(),
    };
    ordersRepository = {
      count: jest.fn(),
    };
    service = new MerchantStoresService(
      repository as unknown as Repository<MerchantStore>,
      ordersRepository as unknown as Repository<Order>,
      new I18nService(),
    );
  });

  it('creates an unverified store owned by the authenticated merchant', async () => {
    const store = {
      id: 'store-1',
      userId: merchant.id,
      storeName: 'Zamalek Bakery',
      logoUrl: null,
      latitude: 30.0444,
      longitude: 31.2357,
      address: '26 July Corridor, Cairo',
      isVerified: false,
      pickupStart: '18:00',
      pickupEnd: '21:00',
      createdAt: new Date('2026-07-10T10:00:00.000Z'),
    } as MerchantStore;
    repository.save.mockResolvedValue(store);

    await expect(
      service.createStore(merchant, {
        storeName: 'Zamalek Bakery',
        latitude: 30.0444,
        longitude: 31.2357,
        address: '26 July Corridor, Cairo',
        pickupStart: '18:00',
        pickupEnd: '21:00',
      }),
    ).resolves.toEqual(store);

    expect(repository.create).toHaveBeenCalledWith({
      userId: merchant.id,
      storeName: 'Zamalek Bakery',
      logoUrl: null,
      latitude: 30.0444,
      longitude: 31.2357,
      address: '26 July Corridor, Cairo',
      pickupStart: '18:00',
      pickupEnd: '21:00',
      isVerified: false,
    });
  });

  it('returns Arabic not-found errors when requested', async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(service.getStoreForOwner('missing-store', merchant, 'ar')).rejects.toThrow(
      new NotFoundException('المتجر غير موجود'),
    );
  });

  it('rejects access to stores owned by another merchant', async () => {
    repository.findOne.mockResolvedValue({
      id: 'store-1',
      userId: 'other-merchant',
    } as MerchantStore);

    await expect(service.getStoreForOwner('store-1', merchant, 'en')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
