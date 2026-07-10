import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService, SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { FoodItem } from '../food-items/entities/food-item.entity';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { SurpriseBag, SurpriseBagStatus } from '../surprise-bags/entities/surprise-bag.entity';
import { UserRole } from '../users/entities/user.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from './entities/category.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoriesRepository: Repository<Category>,
    @InjectRepository(MerchantStore)
    private readonly storesRepository: Repository<MerchantStore>,
    @InjectRepository(SurpriseBag)
    private readonly bagsRepository: Repository<SurpriseBag>,
    @InjectRepository(FoodItem)
    private readonly itemsRepository: Repository<FoodItem>,
    private readonly i18n: I18nService,
  ) {}

  async createCategory(
    user: AuthenticatedUser,
    storeId: string,
    dto: CreateCategoryDto,
    language: SupportedLanguage = 'en',
  ): Promise<Category> {
    await this.assertCanManageStore(user, storeId, language);

    const category = this.categoriesRepository.create({
      storeId,
      name: dto.name.trim(),
    });

    return this.categoriesRepository.save(category);
  }

  async getCategoriesByStore(
    user: AuthenticatedUser,
    storeId: string,
    language: SupportedLanguage = 'en',
  ): Promise<Category[]> {
    await this.assertCanManageStore(user, storeId, language);

    return this.categoriesRepository.find({
      where: { storeId },
      order: { createdAt: 'ASC' },
    });
  }

  async updateCategory(
    user: AuthenticatedUser,
    storeId: string,
    categoryId: string,
    dto: UpdateCategoryDto,
    language: SupportedLanguage = 'en',
  ): Promise<Category> {
    await this.assertCanManageStore(user, storeId, language);

    const category = await this.categoriesRepository.findOne({
      where: { id: categoryId, storeId },
    });

    if (!category) {
      throw new NotFoundException(this.i18n.translate('category.notFound', language));
    }

    category.name = dto.name.trim();

    return this.categoriesRepository.save(category);
  }

  async deleteCategory(
    user: AuthenticatedUser,
    storeId: string,
    categoryId: string,
    language: SupportedLanguage = 'en',
  ): Promise<{ success: true }> {
    await this.assertCanManageStore(user, storeId, language);

    const category = await this.categoriesRepository.findOne({
      where: { id: categoryId, storeId },
    });

    if (!category) {
      throw new NotFoundException(this.i18n.translate('category.notFound', language));
    }

    const activeItemsCount = await this.bagsRepository.count({
      where: {
        storeId,
        categoryId,
        status: SurpriseBagStatus.ACTIVE,
      },
    });

    if (activeItemsCount > 0) {
      throw new BadRequestException(this.i18n.translate('category.deleteBlocked', language));
    }

    const activeFoodItemsCount = await this.itemsRepository.count({
      where: {
        storeId,
        categoryId,
        isActive: true,
      },
    });

    if (activeFoodItemsCount > 0) {
      throw new BadRequestException(this.i18n.translate('category.itemDeleteBlocked', language));
    }

    await this.categoriesRepository.delete({ id: categoryId, storeId });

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

    if (store.userId !== user.id) {
      throw new ForbiddenException(this.i18n.translate('category.forbidden', language));
    }
  }
}
