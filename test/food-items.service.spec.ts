import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { I18nService } from '../src/common/i18n/i18n.service';
import { AuthenticatedUser } from '../src/modules/auth/interfaces/authenticated-user.interface';
import { Category } from '../src/modules/categories/entities/category.entity';
import { FoodItem } from '../src/modules/food-items/entities/food-item.entity';
import { FoodItemsService } from '../src/modules/food-items/food-items.service';
import { MerchantStore } from '../src/modules/merchant-stores/entities/merchant-store.entity';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('FoodItemsService', () => {
  const merchant: AuthenticatedUser = {
    id: 'merchant-1',
    email: 'merchant@example.com',
    role: UserRole.MERCHANT,
  };

  let itemsRepository: {
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
  };
  let storesRepository: {
    findOne: jest.Mock;
  };
  let categoriesRepository: {
    findOne: jest.Mock;
  };
  let service: FoodItemsService;

  beforeEach(() => {
    itemsRepository = {
      create: jest.fn((input) => input),
      save: jest.fn(async (item) => ({ id: 'item-1', ...item })),
      find: jest.fn(),
      findOne: jest.fn(),
    };
    storesRepository = {
      findOne: jest.fn(),
    };
    categoriesRepository = {
      findOne: jest.fn(),
    };
    service = new FoodItemsService(
      itemsRepository as unknown as Repository<FoodItem>,
      storesRepository as unknown as Repository<MerchantStore>,
      categoriesRepository as unknown as Repository<Category>,
      new I18nService(),
    );
  });

  it('creates a categorized food item for an owned store', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: merchant.id });
    categoriesRepository.findOne.mockResolvedValue({ id: 'category-1', storeId: 'store-1' });

    await expect(
      service.createItem(
        merchant,
        'store-1',
        {
          categoryId: 'category-1',
          name: 'Croissant box',
          description: 'Fresh croissants from today.',
          imageUrl: '/uploads/croissant.webp',
          basePrice: '120.00',
        },
        'en',
      ),
    ).resolves.toMatchObject({
      id: 'item-1',
      storeId: 'store-1',
      categoryId: 'category-1',
      name: 'Croissant box',
      isActive: true,
    });
    expect(itemsRepository.create).toHaveBeenCalledWith({
      storeId: 'store-1',
      categoryId: 'category-1',
      name: 'Croissant box',
      description: 'Fresh croissants from today.',
      imageUrl: '/uploads/croissant.webp',
      basePrice: '120.00',
      isActive: true,
    });
  });

  it('lists items for an owned store with category relation', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: merchant.id });
    itemsRepository.find.mockResolvedValue([{ id: 'item-1', name: 'Lunch plate' }]);

    await expect(service.listItems(merchant, 'store-1', 'en')).resolves.toEqual([
      { id: 'item-1', name: 'Lunch plate' },
    ]);
    expect(itemsRepository.find).toHaveBeenCalledWith({
      where: { storeId: 'store-1' },
      relations: { category: true },
      order: { createdAt: 'DESC' },
    });
  });

  it('updates item fields and category after validating category ownership', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: merchant.id });
    categoriesRepository.findOne.mockResolvedValue({ id: 'category-2', storeId: 'store-1' });
    const item = {
      id: 'item-1',
      storeId: 'store-1',
      categoryId: 'category-1',
      name: 'Old item',
      description: null,
      imageUrl: null,
      basePrice: '100.00',
      isActive: true,
    };
    itemsRepository.findOne.mockResolvedValue(item);
    itemsRepository.save.mockImplementation(async (input) => input);

    await expect(
      service.updateItem(
        merchant,
        'store-1',
        'item-1',
        {
          categoryId: 'category-2',
          name: 'Updated item',
          isActive: false,
        },
        'en',
      ),
    ).resolves.toMatchObject({
      id: 'item-1',
      categoryId: 'category-2',
      name: 'Updated item',
      isActive: false,
    });
  });

  it('soft deletes an item by marking it inactive', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: merchant.id });
    const item = { id: 'item-1', storeId: 'store-1', isActive: true };
    itemsRepository.findOne.mockResolvedValue(item);
    itemsRepository.save.mockImplementation(async (input) => input);

    await expect(service.deleteItem(merchant, 'store-1', 'item-1', 'en')).resolves.toEqual({
      success: true,
    });
    expect(itemsRepository.save).toHaveBeenCalledWith({ id: 'item-1', storeId: 'store-1', isActive: false });
  });

  it('rejects item management for another merchant store', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: 'other-merchant' });

    await expect(
      service.createItem(
        merchant,
        'store-1',
        {
          categoryId: 'category-1',
          name: 'Croissant box',
          basePrice: '120.00',
        },
        'en',
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('returns not found when category or item is missing', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: merchant.id });
    categoriesRepository.findOne.mockResolvedValue(null);

    await expect(
      service.createItem(
        merchant,
        'store-1',
        {
          categoryId: 'missing-category',
          name: 'Croissant box',
          basePrice: '120.00',
        },
        'en',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    categoriesRepository.findOne.mockResolvedValue({ id: 'category-1', storeId: 'store-1' });
    itemsRepository.findOne.mockResolvedValue(null);

    await expect(service.getItem(merchant, 'store-1', 'missing-item', 'en')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
