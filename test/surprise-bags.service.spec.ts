import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { I18nService } from '../src/common/i18n/i18n.service';
import { AuthenticatedUser } from '../src/modules/auth/interfaces/authenticated-user.interface';
import { Category } from '../src/modules/categories/entities/category.entity';
import { FoodItem } from '../src/modules/food-items/entities/food-item.entity';
import { MerchantStore } from '../src/modules/merchant-stores/entities/merchant-store.entity';
import { SurpriseBag, SurpriseBagStatus } from '../src/modules/surprise-bags/entities/surprise-bag.entity';
import { SurpriseBagsService } from '../src/modules/surprise-bags/surprise-bags.service';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('SurpriseBagsService', () => {
  const merchant: AuthenticatedUser = {
    id: 'merchant-1',
    email: 'merchant@example.com',
    role: UserRole.MERCHANT,
  };

  let bagsRepository: {
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
  };
  let storesRepository: {
    findOne: jest.Mock;
  };
  let categoriesRepository: {
    findOne: jest.Mock;
  };
  let itemsRepository: {
    findOne: jest.Mock;
  };
  let service: SurpriseBagsService;

  beforeEach(() => {
    bagsRepository = {
      create: jest.fn((input) => input as SurpriseBag),
      save: jest.fn(),
      find: jest.fn(),
    };
    storesRepository = {
      findOne: jest.fn(),
    };
    categoriesRepository = {
      findOne: jest.fn(),
    };
    itemsRepository = {
      findOne: jest.fn(),
    };
    service = new SurpriseBagsService(
      bagsRepository as unknown as Repository<SurpriseBag>,
      storesRepository as unknown as Repository<MerchantStore>,
      categoriesRepository as unknown as Repository<Category>,
      itemsRepository as unknown as Repository<FoodItem>,
      new I18nService(),
    );
  });

  it('creates an active surprise bag for a store owned by the merchant', async () => {
    storesRepository.findOne.mockResolvedValue({
      id: 'store-1',
      userId: merchant.id,
    } as MerchantStore);
    categoriesRepository.findOne.mockResolvedValue({
      id: 'category-1',
      storeId: 'store-1',
      name: 'Bakery & Pastries',
    } as Category);
    const bag = {
      id: 'bag-1',
      storeId: 'store-1',
      title: 'Evening bakery box',
      categoryId: 'category-1',
      originalPrice: '180.00',
      discountedPrice: '75.00',
      availableQuantity: 4,
      status: SurpriseBagStatus.ACTIVE,
      expirationTime: new Date('2026-07-10T21:00:00.000Z'),
    } as SurpriseBag;
    bagsRepository.save.mockResolvedValue(bag);

    await expect(
      service.createForStore(
        merchant,
        'store-1',
        {
          title: 'Evening bakery box',
          categoryId: 'category-1',
          originalPrice: '180.00',
          discountedPrice: '75.00',
          availableQuantity: 4,
          imageUrl: '/uploads/bag.png',
          expirationTime: '2026-07-10T21:00:00.000Z',
        },
        'en',
      ),
    ).resolves.toEqual(bag);

    expect(bagsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        storeId: 'store-1',
        categoryId: 'category-1',
        title: 'Evening bakery box',
        imageUrl: '/uploads/bag.png',
        status: SurpriseBagStatus.ACTIVE,
      }),
    );
  });

  it('returns Arabic errors for missing stores', async () => {
    storesRepository.findOne.mockResolvedValue(null);

    await expect(
      service.createForStore(
        merchant,
        'missing-store',
        {
          title: 'Lunch box',
          categoryId: 'category-1',
          originalPrice: '150.00',
          discountedPrice: '70.00',
          availableQuantity: 3,
          expirationTime: '2026-07-10T18:00:00.000Z',
        },
        'ar',
      ),
    ).rejects.toThrow(new NotFoundException('المتجر غير موجود'));
  });

  it('rejects merchants creating bags for another merchant store', async () => {
    storesRepository.findOne.mockResolvedValue({
      id: 'store-1',
      userId: 'other-merchant',
    } as MerchantStore);

    await expect(
      service.createForStore(
        merchant,
        'store-1',
        {
          title: 'Dinner box',
          categoryId: 'category-1',
          originalPrice: '200.00',
          discountedPrice: '90.00',
          availableQuantity: 2,
          expirationTime: '2026-07-10T21:00:00.000Z',
        },
        'en',
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects creating bags with a category from another store', async () => {
    storesRepository.findOne.mockResolvedValue({
      id: 'store-1',
      userId: merchant.id,
    } as MerchantStore);
    categoriesRepository.findOne.mockResolvedValue(null);

    await expect(
      service.createForStore(
        merchant,
        'store-1',
        {
          title: 'Dinner box',
          categoryId: 'other-store-category',
          originalPrice: '200.00',
          discountedPrice: '90.00',
          availableQuantity: 2,
          expirationTime: '2026-07-10T21:00:00.000Z',
        },
        'en',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('creates a surprise bag linked to an active item from the same category', async () => {
    storesRepository.findOne.mockResolvedValue({
      id: 'store-1',
      userId: merchant.id,
    } as MerchantStore);
    categoriesRepository.findOne.mockResolvedValue({
      id: 'category-1',
      storeId: 'store-1',
    } as Category);
    itemsRepository.findOne.mockResolvedValue({
      id: 'item-1',
      storeId: 'store-1',
      categoryId: 'category-1',
      isActive: true,
    } as FoodItem);
    bagsRepository.save.mockImplementation(async (bag) => bag);

    await expect(
      service.createForStore(
        merchant,
        'store-1',
        {
          title: 'Croissant rescue box',
          categoryId: 'category-1',
          itemId: 'item-1',
          originalPrice: '180.00',
          discountedPrice: '75.00',
          availableQuantity: 4,
          expirationTime: '2026-07-10T21:00:00.000Z',
        },
        'en',
      ),
    ).resolves.toMatchObject({
      itemId: 'item-1',
      categoryId: 'category-1',
    });
    expect(itemsRepository.findOne).toHaveBeenCalledWith({
      where: {
        id: 'item-1',
        storeId: 'store-1',
        categoryId: 'category-1',
        isActive: true,
      },
    });
  });
});
