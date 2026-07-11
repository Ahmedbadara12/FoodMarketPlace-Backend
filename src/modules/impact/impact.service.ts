import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, FindOperator, Repository } from 'typeorm';
import { LoyaltyAccount } from '../loyalty/entities/loyalty-account.entity';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { Order, OrderStatus } from '../orders/entities/order.entity';
import { User } from '../users/entities/user.entity';
import { ImpactQueryDto } from './dto/impact-query.dto';
import { CommunityImpactSummary, ImpactMapPoint } from './interfaces/impact-map-response.interface';

const MEALS_PER_BAG = 1.6;
const KG_WASTE_PER_BAG = 1.2;

@Injectable()
export class ImpactService {
  constructor(
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    @InjectRepository(MerchantStore)
    private readonly storesRepository: Repository<MerchantStore>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(LoyaltyAccount)
    private readonly loyaltyAccountsRepository: Repository<LoyaltyAccount>,
  ) {}

  async getImpactMap(query: ImpactQueryDto = {}): Promise<{ summary: CommunityImpactSummary; points: ImpactMapPoint[] }> {
    const stores = await this.storesRepository.find({ where: query.city ? { address: undefined } : {}, order: { createdAt: 'DESC' } });
    const orders = await this.findRescuedOrders(query);
    const points = this.buildImpactPoints(stores, orders, query);

    return {
      summary: this.buildSummary(orders),
      points,
    };
  }

  async getPersonalImpact(userId: string): Promise<Record<string, unknown>> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const orders = await this.ordersRepository.find({
      where: {
        consumerId: userId,
      },
      relations: { store: true },
      order: { createdAt: 'DESC' },
    });
    const rescuedOrders = orders.filter((order) => [OrderStatus.PAID, OrderStatus.CLAIMED].includes(order.status));
    const account = await this.loyaltyAccountsRepository.findOne({ where: { userId } });
    const summary = this.buildSummary(rescuedOrders);

    return {
      userId,
      rescuedOrders: summary.totalRescuedOrders,
      rescuedBags: summary.totalRescuedBags,
      estimatedMealsSaved: summary.estimatedMealsSaved,
      estimatedKgWasteAvoided: summary.estimatedKgWasteAvoided,
      totalSavingsEgp: summary.totalSavingsEgp,
      loyaltyTier: account?.tier ?? null,
      pointsBalance: account?.pointsBalance ?? 0,
      monthlyStats: this.groupOrdersByMonth(rescuedOrders),
    };
  }

  async getNeighborhoodImpact(query: ImpactQueryDto = {}): Promise<Record<string, unknown>> {
    const orders = await this.findRescuedOrders(query);
    const stores = await this.storesRepository.find();
    const points = this.buildImpactPoints(stores, orders, query);
    const summary = this.buildSummary(orders);
    const topMerchants = points
      .sort((a, b) => b.rescuedOrders - a.rescuedOrders)
      .slice(0, 5)
      .map((point) => ({
        storeId: point.storeId,
        storeName: point.storeName,
        rescuedOrders: point.rescuedOrders,
        savingsEgp: point.savingsEgp,
      }));

    return {
      city: query.city ?? null,
      neighborhood: query.neighborhood ?? null,
      summary,
      topMerchants,
      trends: this.groupOrdersByMonth(orders),
    };
  }

  async getMerchantImpact(userId: string): Promise<Record<string, unknown>[]> {
    const stores = await this.storesRepository.find({ where: { userId } });
    const orders = await this.ordersRepository.find({
      where: stores.map((store) => ({ storeId: store.id })),
      relations: { store: true },
      order: { createdAt: 'DESC' },
    });

    return stores.map((store) => {
      const storeOrders = orders.filter((order) => order.storeId === store.id && [OrderStatus.PAID, OrderStatus.CLAIMED].includes(order.status));
      const summary = this.buildSummary(storeOrders);
      return {
        storeId: store.id,
        storeName: store.storeName,
        city: this.extractCity(store.address),
        neighborhood: this.extractNeighborhood(store.address),
        ...summary,
        monthlyStats: this.groupOrdersByMonth(storeOrders),
      };
    });
  }

  async getAdminImpactDashboard(query: ImpactQueryDto = {}): Promise<Record<string, unknown>> {
    const orders = await this.findRescuedOrders(query);
    const stores = await this.storesRepository.find();
    const points = this.buildImpactPoints(stores, orders, query);
    const byCity = this.groupPoints(points, (point) => point.city);

    return {
      summary: this.buildSummary(orders),
      topNeighborhoods: this.groupPoints(points, (point) => `${point.city}:${point.neighborhood}`).slice(0, 10),
      topMerchants: points
        .sort((a, b) => b.rescuedOrders - a.rescuedOrders)
        .slice(0, 10),
      byCity,
      methodology: this.getMethodology(),
    };
  }

  async getMethodology(): Promise<Record<string, unknown>> {
    return {
      version: '1.0',
      mealsPerBagAssumption: MEALS_PER_BAG,
      kgWastePerBagAssumption: KG_WASTE_PER_BAG,
      countedStatuses: [OrderStatus.PAID, OrderStatus.CLAIMED],
      notes: [
        'Impact is estimated from completed rescue orders and quantities.',
        'Savings are based on original bag price minus discounted rescue price.',
        'Neighborhood and city are inferred from merchant store addresses.',
      ],
      confidence: 'medium',
    };
  }

  private async findRescuedOrders(query: ImpactQueryDto): Promise<Order[]> {
    let createdAt: FindOperator<Date> | undefined;
    if (query.from && query.to) {
      createdAt = Between(new Date(query.from), new Date(query.to));
    }

    const orders = await this.ordersRepository.find({
      where: [
        { status: OrderStatus.PAID, ...(createdAt ? { createdAt } : {}) },
        { status: OrderStatus.CLAIMED, ...(createdAt ? { createdAt } : {}) },
      ],
      relations: { store: true, bag: true },
      order: { createdAt: 'DESC' },
    });

    return orders.filter((order) => {
      const city = this.extractCity(order.store?.address ?? '');
      const neighborhood = this.extractNeighborhood(order.store?.address ?? '');
      if (query.city && city.toLowerCase() !== query.city.toLowerCase()) {
        return false;
      }
      if (query.neighborhood && neighborhood.toLowerCase() !== query.neighborhood.toLowerCase()) {
        return false;
      }
      return true;
    });
  }

  private buildImpactPoints(stores: MerchantStore[], orders: Order[], query: ImpactQueryDto): ImpactMapPoint[] {
    return stores
      .map((store) => {
        const city = this.extractCity(store.address);
        const neighborhood = this.extractNeighborhood(store.address);
        if (query.city && city.toLowerCase() !== query.city.toLowerCase()) {
          return null;
        }
        if (query.neighborhood && neighborhood.toLowerCase() !== query.neighborhood.toLowerCase()) {
          return null;
        }

        const storeOrders = orders.filter((order) => order.storeId === store.id);
        const rescuedBags = storeOrders.reduce((sum, order) => sum + order.quantity, 0);
        const grossValue = storeOrders.reduce((sum, order) => sum + this.getOriginalValue(order), 0);
        const actualValue = storeOrders.reduce((sum, order) => sum + Number(order.totalAmount), 0);

        return {
          storeId: store.id,
          storeName: store.storeName,
          city,
          neighborhood,
          latitude: store.latitude,
          longitude: store.longitude,
          rescuedOrders: storeOrders.length,
          rescuedBags,
          estimatedMealsSaved: Number((rescuedBags * MEALS_PER_BAG).toFixed(1)),
          estimatedKgWasteAvoided: Number((rescuedBags * KG_WASTE_PER_BAG).toFixed(1)),
          savingsEgp: (grossValue - actualValue).toFixed(2),
        } satisfies ImpactMapPoint;
      })
      .filter((point): point is ImpactMapPoint => Boolean(point))
      .sort((a, b) => b.rescuedOrders - a.rescuedOrders);
  }

  private buildSummary(orders: Order[]): CommunityImpactSummary {
    const totalRescuedBags = orders.reduce((sum, order) => sum + order.quantity, 0);
    const totalGross = orders.reduce((sum, order) => sum + this.getOriginalValue(order), 0);
    const totalActual = orders.reduce((sum, order) => sum + Number(order.totalAmount), 0);

    return {
      totalRescuedOrders: orders.length,
      totalRescuedBags,
      estimatedMealsSaved: Number((totalRescuedBags * MEALS_PER_BAG).toFixed(1)),
      estimatedKgWasteAvoided: Number((totalRescuedBags * KG_WASTE_PER_BAG).toFixed(1)),
      totalSavingsEgp: (totalGross - totalActual).toFixed(2),
      totalGrossRescueValueEgp: totalGross.toFixed(2),
    };
  }

  private groupOrdersByMonth(orders: Order[]): Array<{ month: string; rescuedOrders: number; rescuedBags: number }> {
    const map = new Map<string, { rescuedOrders: number; rescuedBags: number }>();
    for (const order of orders) {
      const month = order.createdAt.toISOString().slice(0, 7);
      const current = map.get(month) ?? { rescuedOrders: 0, rescuedBags: 0 };
      current.rescuedOrders += 1;
      current.rescuedBags += order.quantity;
      map.set(month, current);
    }

    return Array.from(map.entries())
      .map(([month, values]) => ({ month, ...values }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }

  private groupPoints(points: ImpactMapPoint[], keySelector: (point: ImpactMapPoint) => string): Array<Record<string, unknown>> {
    const map = new Map<string, { rescuedOrders: number; rescuedBags: number; savings: number }>();
    for (const point of points) {
      const key = keySelector(point);
      const current = map.get(key) ?? { rescuedOrders: 0, rescuedBags: 0, savings: 0 };
      current.rescuedOrders += point.rescuedOrders;
      current.rescuedBags += point.rescuedBags;
      current.savings += Number(point.savingsEgp);
      map.set(key, current);
    }

    return Array.from(map.entries())
      .map(([key, value]) => ({
        key,
        rescuedOrders: value.rescuedOrders,
        rescuedBags: value.rescuedBags,
        savingsEgp: value.savings.toFixed(2),
      }))
      .sort((a, b) => Number(b.rescuedOrders) - Number(a.rescuedOrders));
  }

  private extractCity(address: string): string {
    const parts = address.split(',').map((part) => part.trim()).filter(Boolean);
    return parts.at(-1) ?? 'Unknown';
  }

  private extractNeighborhood(address: string): string {
    const parts = address.split(',').map((part) => part.trim()).filter(Boolean);
    return parts.length >= 2 ? parts[parts.length - 2] : parts[0] ?? 'Unknown';
  }

  private getOriginalValue(order: Order): number {
    return Number(order.bag?.originalPrice ?? order.totalAmount) * order.quantity;
  }
}
