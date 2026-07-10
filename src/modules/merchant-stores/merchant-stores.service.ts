import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';
import { AppCacheService } from '../../common/cache/app-cache.service';
import { SupportedLanguage, I18nService } from '../../common/i18n/i18n.service';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { normalizePagination, toPaginatedResult } from '../../common/pagination/pagination.util';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { Order } from '../orders/entities/order.entity';
import { UserRole } from '../users/entities/user.entity';
import { CreateMerchantStoreDto } from './dto/create-merchant-store.dto';
import { ListMerchantStoresQueryDto } from './dto/list-merchant-stores-query.dto';
import { UpdateMerchantStoreDto } from './dto/update-merchant-store.dto';
import { MerchantStore } from './entities/merchant-store.entity';
import { StoreStaffRole } from './entities/store-staff.entity';
import { StoreStaffService } from './store-staff.service';

@Injectable()
export class MerchantStoresService {
  constructor(
    @InjectRepository(MerchantStore)
    private readonly storesRepository: Repository<MerchantStore>,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    private readonly i18n: I18nService,
    private readonly storeStaffService?: StoreStaffService,
    private readonly cacheService?: AppCacheService,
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

    const savedStore = await this.storesRepository.save(store);
    await this.cacheService?.deleteByPrefix(this.verifiedStoresCachePrefix());

    return savedStore;
  }

  async listMyStores(user: AuthenticatedUser): Promise<MerchantStore[]> {
    const ownedStores = await this.storesRepository.find({
      where: { userId: user.id },
      order: { createdAt: 'DESC' },
    });
    const staffStores = this.storeStaffService ? await this.storeStaffService.listStoresForStaff(user.id) : [];
    const storesById = new Map<string, MerchantStore>();

    for (const store of [...ownedStores, ...staffStores]) {
      storesById.set(store.id, store);
    }

    return Array.from(storesById.values());
  }

  async listAllStores(query: ListMerchantStoresQueryDto = {}): Promise<PaginatedResult<MerchantStore>> {
    const cacheKey = this.verifiedStoresCacheKey(query);
    const cachedResult = cacheKey
      ? await this.cacheService?.get<PaginatedResult<MerchantStore>>(cacheKey)
      : null;

    if (cachedResult) {
      return cachedResult;
    }

    const { page, limit, skip } = normalizePagination(query);
    const where = this.buildListAllStoresWhere(query);
    const [items, totalItems] = await this.storesRepository.findAndCount({
      ...(where ? { where } : {}),
      order: { createdAt: 'DESC' },
      relations: { user: true },
      skip,
      take: limit,
    });

    const result = toPaginatedResult(items, totalItems, page, limit);

    if (cacheKey) {
      await this.cacheService?.set(cacheKey, result, 300);
    }

    return result;
  }

  async getStoreForOwner(
    storeId: string,
    user: AuthenticatedUser,
    language: SupportedLanguage = 'en',
    allowedStaffRoles: StoreStaffRole[] = [StoreStaffRole.MANAGER, StoreStaffRole.CASHIER, StoreStaffRole.VIEWER],
  ): Promise<MerchantStore> {
    const store = await this.storesRepository.findOne({ where: { id: storeId } });

    if (!store) {
      throw new NotFoundException(this.i18n.translate('store.notFound', language));
    }

    if (user.role !== UserRole.ADMIN && user.role !== UserRole.SUPERADMIN && store.userId !== user.id) {
      if (this.storeStaffService) {
        await this.storeStaffService.assertCanAccessStore(
          user,
          storeId,
          allowedStaffRoles,
          language,
        );

        return store;
      }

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

    const savedStore = await this.storesRepository.save(store);
    await this.cacheService?.deleteByPrefix(this.verifiedStoresCachePrefix());

    return savedStore;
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
    await this.cacheService?.deleteByPrefix(this.verifiedStoresCachePrefix());
  }

  private verifiedStoresCachePrefix(): string {
    return 'stores:verified:';
  }

  private verifiedStoresCacheKey(query: ListMerchantStoresQueryDto): string | null {
    if (query.isVerified !== true) {
      return null;
    }

    return [
      this.verifiedStoresCachePrefix(),
      query.page ?? 1,
      query.limit ?? 20,
      query.search?.trim() ?? 'all',
    ].join(':');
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

  private buildListAllStoresWhere(
    query: ListMerchantStoresQueryDto,
  ): FindOptionsWhere<MerchantStore>[] | FindOptionsWhere<MerchantStore> | undefined {
    const verificationWhere = query.isVerified === undefined ? {} : { isVerified: query.isVerified };
    const search = query.search?.trim();

    if (!search) {
      return query.isVerified === undefined ? undefined : verificationWhere;
    }

    const pattern = `%${search}%`;

    return [
      { ...verificationWhere, storeName: ILike(pattern) },
      { ...verificationWhere, address: ILike(pattern) },
    ];
  }
}
