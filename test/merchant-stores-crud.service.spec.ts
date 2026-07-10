import { ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { I18nService } from '../src/common/i18n/i18n.service';
import { MerchantStore } from '../src/modules/merchant-stores/entities/merchant-store.entity';
import { MerchantStoresService } from '../src/modules/merchant-stores/merchant-stores.service';
import { Order } from '../src/modules/orders/entities/order.entity';

describe('MerchantStoresService CRUD', () => {
  let storesRepository: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
    find: jest.Mock;
    findAndCount: jest.Mock;
    remove: jest.Mock;
  };
  let ordersRepository: {
    count: jest.Mock;
  };
  let service: MerchantStoresService;

  beforeEach(() => {
    storesRepository = {
      create: jest.fn(),
      save: jest.fn(async (store) => store),
      findOne: jest.fn(),
      find: jest.fn(),
      findAndCount: jest.fn(),
      remove: jest.fn(async (store) => store),
    };
    ordersRepository = {
      count: jest.fn(),
    };
    service = new MerchantStoresService(
      storesRepository as unknown as Repository<MerchantStore>,
      ordersRepository as unknown as Repository<Order>,
      new I18nService(),
    );
  });

  it('paginates and filters stores for admin review', async () => {
    storesRepository.findAndCount.mockResolvedValue([[{ id: 'store-1' }], 8]);

    await expect(service.listAllStores({ page: 2, limit: 3, isVerified: false, search: 'bakery' })).resolves.toEqual({
      items: [{ id: 'store-1' }],
      pagination: {
        page: 2,
        limit: 3,
        totalItems: 8,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: true,
      },
    });
    expect(storesRepository.findAndCount).toHaveBeenCalledWith({
      where: [
        { isVerified: false, storeName: expect.any(Object) },
        { isVerified: false, address: expect.any(Object) },
      ],
      order: { createdAt: 'DESC' },
      relations: { user: true },
      skip: 3,
      take: 3,
    });
  });

  it('updates a store and preserves existing values when fields are omitted', async () => {
    storesRepository.findOne.mockResolvedValue({
      id: 'store-1',
      storeName: 'Old name',
      logoUrl: null,
      latitude: 30,
      longitude: 31,
      address: 'Old address',
      pickupStart: '18:00',
      pickupEnd: '21:00',
      isVerified: false,
    });

    await expect(
      service.updateStore('store-1', { storeName: 'New name', isVerified: true }, 'en'),
    ).resolves.toMatchObject({ storeName: 'New name', isVerified: true, address: 'Old address' });
  });

  it('verifies a store', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', isVerified: false });

    await expect(service.verifyStore('store-1', 'en')).resolves.toMatchObject({ isVerified: true });
  });

  it('deletes stores without orders', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1' });
    ordersRepository.count.mockResolvedValue(0);

    await service.deleteStore('store-1', 'en');

    expect(storesRepository.remove).toHaveBeenCalledWith({ id: 'store-1' });
  });

  it('rejects deleting stores that already have orders', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1' });
    ordersRepository.count.mockResolvedValue(2);

    await expect(service.deleteStore('store-1', 'en')).rejects.toBeInstanceOf(ConflictException);
  });

  it('returns Arabic not-found errors', async () => {
    storesRepository.findOne.mockResolvedValue(null);

    await expect(service.verifyStore('missing-store', 'ar')).rejects.toThrow(
      new NotFoundException('المتجر غير موجود'),
    );
  });
});
