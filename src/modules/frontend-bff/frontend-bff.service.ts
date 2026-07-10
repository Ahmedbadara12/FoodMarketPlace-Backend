import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, Repository } from 'typeorm';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { Category } from '../categories/entities/category.entity';
import { DiscoverBagsQueryDto } from '../discovery/dto/discover-bags-query.dto';
import { DiscoveryService } from '../discovery/discovery.service';
import { MerchantStoresService } from '../merchant-stores/merchant-stores.service';
import { Order, OrderStatus } from '../orders/entities/order.entity';
import { Review } from '../reviews/entities/review.entity';
import { SurpriseBag, SurpriseBagStatus } from '../surprise-bags/entities/surprise-bag.entity';
import { MerchantDashboardResponse } from './interfaces/merchant-dashboard-response.interface';
import { MobileHomeResponse, MobileHomeStoreSummary } from './interfaces/mobile-home-response.interface';

const MOBILE_HOME_BAG_LIMIT = 20;
const LOW_STOCK_THRESHOLD = 2;

@Injectable()
export class FrontendBffService {
  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly merchantStoresService: MerchantStoresService,
    @InjectRepository(Category)
    private readonly categoriesRepository: Repository<Category>,
    @InjectRepository(SurpriseBag)
    private readonly bagsRepository: Repository<SurpriseBag>,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    @InjectRepository(Review)
    private readonly reviewsRepository: Repository<Review>,
  ) {}

  async getMobileHome(query: DiscoverBagsQueryDto): Promise<MobileHomeResponse> {
    const featuredBags = await this.discoveryService.findNearbyBags({
      ...query,
      limit: query.limit ?? MOBILE_HOME_BAG_LIMIT,
    });
    const storeIds = Array.from(new Set(featuredBags.map((result) => result.bag.storeId)));
    const categories = storeIds.length === 0
      ? []
      : await this.categoriesRepository.find({
        where: { storeId: In(storeIds) },
        order: { name: 'ASC' },
      });

    return {
      categories,
      featuredBags,
      nearbyStores: this.toNearbyStoreSummaries(featuredBags),
    };
  }

  async getMerchantDashboardSummary(
    user: AuthenticatedUser,
    storeId: string,
    language: SupportedLanguage = 'en',
  ): Promise<MerchantDashboardResponse> {
    const store = await this.merchantStoresService.getStoreForOwner(storeId, user, language);
    const todayRange = this.todayRange();
    const [activeBags, todayOrders, reviews] = await Promise.all([
      this.bagsRepository.find({
        where: { storeId, status: SurpriseBagStatus.ACTIVE },
        relations: { category: true, item: true },
        order: { expirationTime: 'ASC' },
      }),
      this.ordersRepository.find({
        where: { storeId, createdAt: Between(todayRange.start, todayRange.end) },
        relations: { bag: true, consumer: true },
        order: { createdAt: 'ASC' },
      }),
      this.reviewsRepository.find({
        where: { order: { storeId } },
      }),
    ]);
    const lowStockBags = activeBags.filter((bag) => bag.availableQuantity <= LOW_STOCK_THRESHOLD);
    const pickupQueue = todayOrders.filter((order) => order.status === OrderStatus.PAID);
    const revenue = todayOrders
      .filter((order) => [OrderStatus.PAID, OrderStatus.CLAIMED].includes(order.status))
      .reduce((sum, order) => sum + Number(order.totalAmount), 0);

    return {
      store: {
        id: store.id,
        storeName: store.storeName,
        logoUrl: store.logoUrl,
        isVerified: store.isVerified,
        pickupStart: store.pickupStart,
        pickupEnd: store.pickupEnd,
      },
      metrics: {
        todayOrders: todayOrders.length,
        todayRevenue: revenue.toFixed(2),
        activeBags: activeBags.length,
        lowStockBags: lowStockBags.length,
        averageRating: this.averageRating(reviews),
        pickupQueue: pickupQueue.length,
      },
      lowStockBags,
      pickupQueue,
    };
  }

  private toNearbyStoreSummaries(featuredBags: MobileHomeResponse['featuredBags']): MobileHomeStoreSummary[] {
    const stores = new Map<string, MobileHomeStoreSummary>();

    for (const result of featuredBags) {
      const store = result.bag.store;

      if (!store) {
        continue;
      }

      const existing = stores.get(store.id);
      stores.set(store.id, {
        id: store.id,
        storeName: store.storeName,
        logoUrl: store.logoUrl,
        latitude: store.latitude,
        longitude: store.longitude,
        address: store.address,
        pickupStart: store.pickupStart,
        pickupEnd: store.pickupEnd,
        distanceKm: existing ? Math.min(existing.distanceKm, result.distanceKm) : result.distanceKm,
        activeBagCount: (existing?.activeBagCount ?? 0) + 1,
      });
    }

    return Array.from(stores.values()).sort((left, right) => left.distanceKm - right.distanceKm);
  }

  private todayRange(): { start: Date; end: Date } {
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    return { start, end };
  }

  private averageRating(reviews: Review[]): number {
    if (reviews.length === 0) {
      return 0;
    }

    const total = reviews.reduce((sum, review) => sum + review.rating, 0);

    return Number((total / reviews.length).toFixed(2));
  }
}
