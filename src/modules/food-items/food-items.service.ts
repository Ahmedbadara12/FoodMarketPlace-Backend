import { ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService, SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { Category } from '../categories/entities/category.entity';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { StoreStaffRole } from '../merchant-stores/entities/store-staff.entity';
import { StoreStaffService } from '../merchant-stores/store-staff.service';
import { UserRole } from '../users/entities/user.entity';
import { CreateFoodItemDto } from './dto/create-food-item.dto';
import { UpdateFoodItemDto } from './dto/update-food-item.dto';
import { FoodItem } from './entities/food-item.entity';

@Injectable()
export class FoodItemsService {
  constructor(
    @InjectRepository(FoodItem)
    private readonly itemsRepository: Repository<FoodItem>,
    @InjectRepository(MerchantStore)
    private readonly storesRepository: Repository<MerchantStore>,
    @InjectRepository(Category)
    private readonly categoriesRepository: Repository<Category>,
    private readonly i18n: I18nService,
    @Optional()
    private readonly storeStaffService?: StoreStaffService,
  ) {}

  async createItem(
    user: AuthenticatedUser,
    storeId: string,
    dto: CreateFoodItemDto,
    language: SupportedLanguage = 'en',
  ): Promise<FoodItem> {
    await this.assertCanManageStore(user, storeId, language);
    await this.assertCategoryBelongsToStore(dto.categoryId, storeId, language);

    const item = this.itemsRepository.create({
      storeId,
      categoryId: dto.categoryId,
      name: dto.name.trim(),
      description: dto.description ?? null,
      imageUrl: dto.imageUrl ?? null,
      basePrice: dto.basePrice,
      isActive: true,
    });

    return this.itemsRepository.save(item);
  }

  async listItems(
    user: AuthenticatedUser,
    storeId: string,
    language: SupportedLanguage = 'en',
  ): Promise<FoodItem[]> {
    await this.assertCanManageStore(user, storeId, language);

    return this.itemsRepository.find({
      where: { storeId },
      relations: { category: true },
      order: { createdAt: 'DESC' },
    });
  }

  async getItem(
    user: AuthenticatedUser,
    storeId: string,
    itemId: string,
    language: SupportedLanguage = 'en',
  ): Promise<FoodItem> {
    await this.assertCanManageStore(user, storeId, language);

    const item = await this.itemsRepository.findOne({
      where: { id: itemId, storeId },
      relations: { category: true },
    });

    if (!item) {
      throw new NotFoundException(this.i18n.translate('item.notFound', language));
    }

    return item;
  }

  async updateItem(
    user: AuthenticatedUser,
    storeId: string,
    itemId: string,
    dto: UpdateFoodItemDto,
    language: SupportedLanguage = 'en',
  ): Promise<FoodItem> {
    const item = await this.getItem(user, storeId, itemId, language);

    if (dto.categoryId) {
      await this.assertCategoryBelongsToStore(dto.categoryId, storeId, language);
      item.categoryId = dto.categoryId;
    }

    if (dto.name !== undefined) {
      item.name = dto.name.trim();
    }

    if (dto.description !== undefined) {
      item.description = dto.description ?? null;
    }

    if (dto.imageUrl !== undefined) {
      item.imageUrl = dto.imageUrl ?? null;
    }

    if (dto.basePrice !== undefined) {
      item.basePrice = dto.basePrice;
    }

    if (dto.isActive !== undefined) {
      item.isActive = dto.isActive;
    }

    return this.itemsRepository.save(item);
  }

  async deleteItem(
    user: AuthenticatedUser,
    storeId: string,
    itemId: string,
    language: SupportedLanguage = 'en',
  ): Promise<{ success: true }> {
    const item = await this.getItem(user, storeId, itemId, language);
    item.isActive = false;
    await this.itemsRepository.save(item);

    return { success: true };
  }

  private async assertCanManageStore(
    user: AuthenticatedUser,
    storeId: string,
    language: SupportedLanguage,
  ): Promise<void> {
    const store = await this.storesRepository.findOne({ where: { id: storeId } });

    if (!store) {
      throw new NotFoundException(this.i18n.translate('store.notFound', language));
    }

    if ([UserRole.ADMIN, UserRole.SUPERADMIN].includes(user.role)) {
      return;
    }

    if (store.userId === user.id) {
      return;
    }

    if (this.storeStaffService) {
      await this.storeStaffService.assertCanAccessStore(user, storeId, [StoreStaffRole.MANAGER], language);
      return;
    }

    throw new ForbiddenException(this.i18n.translate('item.forbidden', language));
  }

  private async assertCategoryBelongsToStore(
    categoryId: string,
    storeId: string,
    language: SupportedLanguage,
  ): Promise<void> {
    const category = await this.categoriesRepository.findOne({
      where: { id: categoryId, storeId },
    });

    if (!category) {
      throw new NotFoundException(this.i18n.translate('category.notFound', language));
    }
  }
}
