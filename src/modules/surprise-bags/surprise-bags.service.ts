import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService, SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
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
    private readonly i18n: I18nService,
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

    if (user.role !== UserRole.ADMIN && store.userId !== user.id) {
      throw new ForbiddenException(this.i18n.translate('bag.forbidden', language));
    }

    const bag = this.bagsRepository.create({
      storeId,
      title: dto.title,
      description: dto.description ?? null,
      imageUrl: dto.imageUrl ?? null,
      category: dto.category,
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
      order: {
        expirationTime: 'ASC',
      },
    });
  }
}
