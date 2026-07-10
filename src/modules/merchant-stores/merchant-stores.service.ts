import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SupportedLanguage, I18nService } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { Order } from '../orders/entities/order.entity';
import { UserRole } from '../users/entities/user.entity';
import { CreateMerchantStoreDto } from './dto/create-merchant-store.dto';
import { UpdateMerchantStoreDto } from './dto/update-merchant-store.dto';
import { MerchantStore } from './entities/merchant-store.entity';

@Injectable()
export class MerchantStoresService {
  constructor(
    @InjectRepository(MerchantStore)
    private readonly storesRepository: Repository<MerchantStore>,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    private readonly i18n: I18nService,
  ) {}

  async createStore(user: AuthenticatedUser, dto: CreateMerchantStoreDto): Promise<MerchantStore> {
    const store = this.storesRepository.create({
      userId: user.id,
      storeName: dto.storeName,
      logoUrl: dto.logoUrl ?? null,
      latitude: dto.latitude,
      longitude: dto.longitude,
      address: dto.address,
      pickupStart: dto.pickupStart,
      pickupEnd: dto.pickupEnd,
      isVerified: false,
    });

    return this.storesRepository.save(store);
  }

  async listMyStores(user: AuthenticatedUser): Promise<MerchantStore[]> {
    return this.storesRepository.find({
      where: { userId: user.id },
      order: { createdAt: 'DESC' },
    });
  }

  async listAllStores(): Promise<MerchantStore[]> {
    return this.storesRepository.find({
      order: { createdAt: 'DESC' },
      relations: { user: true },
    });
  }

  async getStoreForOwner(
    storeId: string,
    user: AuthenticatedUser,
    language: SupportedLanguage = 'en',
  ): Promise<MerchantStore> {
    const store = await this.storesRepository.findOne({ where: { id: storeId } });

    if (!store) {
      throw new NotFoundException(this.i18n.translate('store.notFound', language));
    }

    if (user.role !== UserRole.ADMIN && store.userId !== user.id) {
      throw new ForbiddenException(this.i18n.translate('store.forbidden', language));
    }

    return store;
  }

  async updateStore(
    storeId: string,
    dto: UpdateMerchantStoreDto,
    language: SupportedLanguage = 'en',
  ): Promise<MerchantStore> {
    const store = await this.getStoreById(storeId, language);

    Object.assign(store, {
      ...dto,
      logoUrl: dto.logoUrl === undefined ? store.logoUrl : dto.logoUrl,
    });

    return this.storesRepository.save(store);
  }

  async verifyStore(storeId: string, language: SupportedLanguage = 'en'): Promise<MerchantStore> {
    return this.updateStore(storeId, { isVerified: true }, language);
  }

  async deleteStore(storeId: string, language: SupportedLanguage = 'en'): Promise<void> {
    const store = await this.getStoreById(storeId, language);
    const orderCount = await this.ordersRepository.count({ where: { storeId } });

    if (orderCount > 0) {
      throw new ConflictException(this.i18n.translate('store.deleteBlocked', language));
    }

    await this.storesRepository.remove(store);
  }

  private async getStoreById(
    storeId: string,
    language: SupportedLanguage,
  ): Promise<MerchantStore> {
    const store = await this.storesRepository.findOne({ where: { id: storeId } });

    if (!store) {
      throw new NotFoundException(this.i18n.translate('store.notFound', language));
    }

    return store;
  }
}
