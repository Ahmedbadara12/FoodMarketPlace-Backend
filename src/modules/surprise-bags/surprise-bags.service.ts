import { ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService, SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { Category } from '../categories/entities/category.entity';
import { FoodItem } from '../food-items/entities/food-item.entity';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { StoreStaffRole } from '../merchant-stores/entities/store-staff.entity';
import { StoreStaffService } from '../merchant-stores/store-staff.service';
import { UserRole } from '../users/entities/user.entity';
import { CreateSurpriseBagDto } from './dto/create-surprise-bag.dto';
import { SurpriseBag, SurpriseBagStatus } from './entities/surprise-bag.entity';

@Injectable()
export class SurpriseBagsService {
  constructor(
    @InjectRepository(SurpriseBag)
    private readonly bagsRepository: Repository<SurpriseBag>,
    @InjectRepository(MerchantStore)
    private readonly storesRepository: Repository<MerchantStore>,
    @InjectRepository(Category)
    private readonly categoriesRepository: Repository<Category>,
    @InjectRepository(FoodItem)
    private readonly itemsRepository: Repository<FoodItem>,
    private readonly i18n: I18nService,
    @Optional()
    private readonly storeStaffService?: StoreStaffService,
  ) {}

  async createForStore(
    user: AuthenticatedUser,
    storeId: string,
    dto: CreateSurpriseBagDto,
    language: SupportedLanguage = 'en',
  ): Promise<SurpriseBag> {
    const store = await this.storesRepository.findOne({ where: { id: storeId } });

    if (!store) {
      throw new NotFoundException(this.i18n.translate('store.notFound', language));
    }

    if (![UserRole.ADMIN, UserRole.SUPERADMIN].includes(user.role) && store.userId !== user.id) {
      if (this.storeStaffService) {
        await this.storeStaffService.assertCanAccessStore(user, storeId, [StoreStaffRole.MANAGER], language);
      } else {
        throw new ForbiddenException(this.i18n.translate('bag.forbidden', language));
      }
    }

    const category = await this.categoriesRepository.findOne({
      where: { id: dto.categoryId, storeId },
    });

    if (!category) {
      throw new NotFoundException(this.i18n.translate('category.notFound', language));
    }

    if (dto.itemId) {
      const item = await this.itemsRepository.findOne({
        where: {
          id: dto.itemId,
          storeId,
          categoryId: dto.categoryId,
          isActive: true,
        },
      });

      if (!item) {
        throw new NotFoundException(this.i18n.translate('item.notFound', language));
      }
    }

    const bag = this.bagsRepository.create({
      storeId,
      categoryId: dto.categoryId,
      itemId: dto.itemId ?? null,
      title: dto.title,
      description: dto.description ?? null,
      imageUrl: dto.imageUrl ?? null,
      originalPrice: dto.originalPrice,
      discountedPrice: dto.discountedPrice,
      availableQuantity: dto.availableQuantity,
      status: SurpriseBagStatus.ACTIVE,
      expirationTime: new Date(dto.expirationTime),
    });

    return this.bagsRepository.save(bag);
  }

  async listActiveForStore(storeId: string): Promise<SurpriseBag[]> {
    return this.bagsRepository.find({
      where: {
        storeId,
        status: SurpriseBagStatus.ACTIVE,
      },
      relations: { category: true, item: true },
      order: {
        expirationTime: 'ASC',
      },
    });
  }
}
