import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { I18nService } from '../src/common/i18n/i18n.service';
import { AuthenticatedUser } from '../src/modules/auth/interfaces/authenticated-user.interface';
import { Category } from '../src/modules/categories/entities/category.entity';
import { CategoriesService } from '../src/modules/categories/categories.service';
import { FoodItem } from '../src/modules/food-items/entities/food-item.entity';
import { MerchantStore } from '../src/modules/merchant-stores/entities/merchant-store.entity';
import { SurpriseBagStatus } from '../src/modules/surprise-bags/entities/surprise-bag.entity';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('CategoriesService', () => {
  const merchant: AuthenticatedUser = {
    id: 'merchant-1',
    email: 'merchant@example.com',
    role: UserRole.MERCHANT,
  };
  const admin: AuthenticatedUser = {
    id: 'admin-1',
    email: 'admin@example.com',
    role: UserRole.ADMIN,
  };

  let categoriesRepository: {
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    delete: jest.Mock;
  };
  let storesRepository: {
    findOne: jest.Mock;
  };
  let bagsRepository: {
    count: jest.Mock;
  };
  let itemsRepository: {
    count: jest.Mock;
  };
  let service: CategoriesService;

  beforeEach(() => {
    categoriesRepository = {
      create: jest.fn((input) => input),
      save: jest.fn(async (category) => ({ id: 'category-1', ...category })),
      find: jest.fn(),
      findOne: jest.fn(),
      delete: jest.fn(),
    };
    storesRepository = {
      findOne: jest.fn(),
    };
    bagsRepository = {
      count: jest.fn(),
    };
    itemsRepository = {
      count: jest.fn(),
    };
    service = new CategoriesService(
      categoriesRepository as unknown as Repository<Category>,
      storesRepository as unknown as Repository<MerchantStore>,
      bagsRepository as never,
      itemsRepository as unknown as Repository<FoodItem>,
      new I18nService(),
    );
  });

  it('creates a category for an owned merchant store', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: merchant.id });

    await expect(
      service.createCategory(merchant, 'store-1', { name: 'Bakery & Pastries' }, 'en'),
    ).resolves.toMatchObject({
      id: 'category-1',
      storeId: 'store-1',
      name: 'Bakery & Pastries',
    });
    expect(categoriesRepository.create).toHaveBeenCalledWith({
      storeId: 'store-1',
      name: 'Bakery & Pastries',
    });
  });

  it('lists categories only after store ownership is verified', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: merchant.id });
    categoriesRepository.find.mockResolvedValue([{ id: 'category-1', name: 'Ready Meals' }]);

    await expect(service.getCategoriesByStore(merchant, 'store-1', 'en')).resolves.toEqual([
      { id: 'category-1', name: 'Ready Meals' },
    ]);
    expect(categoriesRepository.find).toHaveBeenCalledWith({
      where: { storeId: 'store-1' },
      order: { createdAt: 'ASC' },
    });
  });

  it('rejects category management for another merchant store', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: 'other-merchant' });

    await expect(
      service.createCategory(merchant, 'store-1', { name: 'Desserts & Drinks' }, 'en'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows admins to manage categories for any store', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: 'merchant-1' });

    await expect(
      service.createCategory(admin, 'store-1', { name: 'Groceries & Dairy' }, 'en'),
    ).resolves.toMatchObject({
      storeId: 'store-1',
      name: 'Groceries & Dairy',
    });
  });

  it('updates a category name for an owned merchant store', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: merchant.id });
    const category = { id: 'category-1', storeId: 'store-1', name: 'Old Name' };
    categoriesRepository.findOne.mockResolvedValue(category);
    categoriesRepository.save.mockImplementation(async (updatedCategory) => updatedCategory);

    await expect(
      service.updateCategory(merchant, 'store-1', 'category-1', { name: ' Fresh Produce & Salads ' }, 'en'),
    ).resolves.toMatchObject({
      id: 'category-1',
      storeId: 'store-1',
      name: 'Fresh Produce & Salads',
    });
    expect(categoriesRepository.save).toHaveBeenCalledWith({
      id: 'category-1',
      storeId: 'store-1',
      name: 'Fresh Produce & Salads',
    });
  });

  it('returns not found when updating a missing category', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: merchant.id });
    categoriesRepository.findOne.mockResolvedValue(null);

    await expect(
      service.updateCategory(merchant, 'store-1', 'missing-category', { name: 'Ready Meals' }, 'en'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('blocks deleting categories with active surprise bags', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: merchant.id });
    categoriesRepository.findOne.mockResolvedValue({ id: 'category-1', storeId: 'store-1' });
    bagsRepository.count.mockResolvedValue(2);
    itemsRepository.count.mockResolvedValue(0);

    await expect(service.deleteCategory(merchant, 'store-1', 'category-1', 'en')).rejects.toThrow(
      new BadRequestException('Category has active surprise bags. Reassign or expire them first'),
    );
    expect(bagsRepository.count).toHaveBeenCalledWith({
      where: {
        storeId: 'store-1',
        categoryId: 'category-1',
        status: SurpriseBagStatus.ACTIVE,
      },
    });
    expect(categoriesRepository.delete).not.toHaveBeenCalled();
  });

  it('blocks deleting categories with active items', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: merchant.id });
    categoriesRepository.findOne.mockResolvedValue({ id: 'category-1', storeId: 'store-1' });
    bagsRepository.count.mockResolvedValue(0);
    itemsRepository.count.mockResolvedValue(1);

    await expect(service.deleteCategory(merchant, 'store-1', 'category-1', 'en')).rejects.toThrow(
      new BadRequestException('Category has active items. Reassign or deactivate them first'),
    );
    expect(itemsRepository.count).toHaveBeenCalledWith({
      where: {
        storeId: 'store-1',
        categoryId: 'category-1',
        isActive: true,
      },
    });
    expect(categoriesRepository.delete).not.toHaveBeenCalled();
  });

  it('updates an owned category name', async () => {
    const category = { id: 'category-1', storeId: 'store-1', name: 'Old Name' };
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: merchant.id });
    categoriesRepository.findOne.mockResolvedValue(category);
    categoriesRepository.save.mockImplementation(async (input) => input);

    await expect(
      service.updateCategory(merchant, 'store-1', 'category-1', { name: 'Desserts & Drinks' }, 'en'),
    ).resolves.toEqual({
      id: 'category-1',
      storeId: 'store-1',
      name: 'Desserts & Drinks',
    });
    expect(categoriesRepository.save).toHaveBeenCalledWith({
      id: 'category-1',
      storeId: 'store-1',
      name: 'Desserts & Drinks',
    });
  });

  it('deletes empty categories', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: merchant.id });
    categoriesRepository.findOne.mockResolvedValue({ id: 'category-1', storeId: 'store-1' });
    bagsRepository.count.mockResolvedValue(0);
    itemsRepository.count.mockResolvedValue(0);

    await expect(service.deleteCategory(merchant, 'store-1', 'category-1', 'en')).resolves.toEqual({
      success: true,
    });
    expect(categoriesRepository.delete).toHaveBeenCalledWith({ id: 'category-1', storeId: 'store-1' });
  });

  it('returns not found for missing stores and categories', async () => {
    storesRepository.findOne.mockResolvedValueOnce(null);

    await expect(
      service.getCategoriesByStore(merchant, 'missing-store', 'en'),
    ).rejects.toBeInstanceOf(NotFoundException);

    storesRepository.findOne.mockResolvedValueOnce({ id: 'store-1', userId: merchant.id });
    categoriesRepository.findOne.mockResolvedValueOnce(null);

    await expect(
      service.deleteCategory(merchant, 'store-1', 'missing-category', 'en'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
