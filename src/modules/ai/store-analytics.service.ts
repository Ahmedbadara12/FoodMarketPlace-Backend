import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { Order, OrderStatus } from '../orders/entities/order.entity';
import { UserRole } from '../users/entities/user.entity';
import {
  StoreAnalyticsInsight,
  StoreAnalyticsRanking,
  StoreAnalyticsResponse,
  StoreAnalyticsTotals,
} from './interfaces/store-analytics.interface';

@Injectable()
export class StoreAnalyticsService {
  constructor(
    @InjectRepository(MerchantStore)
    private readonly storesRepository: Repository<MerchantStore>,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
  ) {}

  async getStoreAnalytics(
    user: AuthenticatedUser,
    storeId: string,
    language: SupportedLanguage = 'en',
  ): Promise<StoreAnalyticsResponse> {
    const store = await this.storesRepository.findOne({ where: { id: storeId } });

    if (!store) {
      throw new NotFoundException(this.text(language, 'storeNotFound'));
    }

    if (user.role !== UserRole.ADMIN && store.userId !== user.id) {
      throw new ForbiddenException(this.text(language, 'forbidden'));
    }

    const orders = await this.ordersRepository.find({
      where: { storeId },
      relations: { bag: { category: true } },
      order: { createdAt: 'DESC' },
    });
    const totals = this.calculateTotals(orders);
    const topCategories = this.rankBy(orders, 'category');
    const topBags = this.rankBy(orders, 'title');

    return {
      storeId,
      totals,
      topCategories,
      topBags,
      insights: this.buildInsights(totals, topCategories, topBags, language),
    };
  }

  private calculateTotals(orders: Order[]): StoreAnalyticsTotals {
    const revenueOrders = orders.filter((order) =>
      [OrderStatus.PAID, OrderStatus.CLAIMED].includes(order.status),
    );
    const grossRevenue = revenueOrders.reduce((sum, order) => sum + Number(order.totalAmount), 0);
    const itemsSold = revenueOrders.reduce((sum, order) => sum + order.quantity, 0);

    return {
      orders: orders.length,
      paid: orders.filter((order) => order.status === OrderStatus.PAID).length,
      claimed: orders.filter((order) => order.status === OrderStatus.CLAIMED).length,
      cancelled: orders.filter((order) => order.status === OrderStatus.CANCELLED).length,
      grossRevenue: grossRevenue.toFixed(2),
      averageOrderValue: revenueOrders.length === 0 ? '0.00' : (grossRevenue / revenueOrders.length).toFixed(2),
      itemsSold,
    };
  }

  private rankBy(orders: Order[], key: 'category' | 'title'): StoreAnalyticsRanking[] {
    const ranking = new Map<string, { orders: number; revenue: number; quantity: number }>();

    for (const order of orders) {
      if (![OrderStatus.PAID, OrderStatus.CLAIMED].includes(order.status)) {
        continue;
      }

      const value = key === 'category' ? order.bag?.category?.name : order.bag?.title;

      if (!value) {
        continue;
      }

      const current = ranking.get(value) ?? { orders: 0, revenue: 0, quantity: 0 };
      ranking.set(value, {
        orders: current.orders + 1,
        revenue: current.revenue + Number(order.totalAmount),
        quantity: current.quantity + order.quantity,
      });
    }

    return Array.from(ranking.entries())
      .map(([value, stats]) => ({
        ...(key === 'category' ? { category: value } : { title: value }),
        orders: stats.orders,
        revenue: stats.revenue.toFixed(2),
        quantity: stats.quantity,
      }))
      .sort((left, right) => Number(right.revenue) - Number(left.revenue))
      .slice(0, 5);
  }

  private buildInsights(
    totals: StoreAnalyticsTotals,
    topCategories: StoreAnalyticsRanking[],
    topBags: StoreAnalyticsRanking[],
    language: SupportedLanguage,
  ): StoreAnalyticsInsight[] {
    const insights: StoreAnalyticsInsight[] = [];

    if (totals.orders === 0) {
      return [{ type: 'no_orders', severity: 'info', message: this.text(language, 'noOrders') }];
    }

    if (topCategories[0]?.category) {
      insights.push({
        type: 'top_category',
        severity: 'info',
        message: this.text(language, 'topCategory', topCategories[0].category),
      });
    }

    if (topBags[0]?.title) {
      insights.push({
        type: 'top_bag',
        severity: 'info',
        message: this.text(language, 'topBag', topBags[0].title),
      });
    }

    if (totals.cancelled / totals.orders >= 0.25) {
      insights.push({
        type: 'cancellations',
        severity: 'warning',
        message: this.text(language, 'cancellations'),
      });
    }

    return insights;
  }

  private text(language: SupportedLanguage, key: string, value?: string): string {
    const dictionary = {
      en: {
        storeNotFound: 'Store not found',
        forbidden: 'You cannot access analytics for this store',
        noOrders: 'No orders yet. Add more active bags and promote pickup times clearly.',
        topCategory: `${value ?? 'This category'} is your strongest category.`,
        topBag: `${value ?? 'This bag'} is your best performing surprise bag.`,
        cancellations: 'Cancelled orders are high. Review pickup window clarity and bag availability.',
      },
      ar: {
        storeNotFound: 'المتجر غير موجود',
        forbidden: 'لا يمكنك الوصول إلى تحليلات هذا المتجر',
        noOrders: 'لا توجد طلبات حتى الآن. أضف حقائب نشطة ووضح مواعيد الاستلام.',
        topCategory: `${value ?? 'هذه الفئة'} هي أقوى فئة لديك.`,
        topBag: `${value ?? 'هذه الحقيبة'} هي أفضل حقيبة مفاجآت أداء.`,
        cancellations: 'معدل إلغاء الطلبات مرتفع. راجع وضوح مواعيد الاستلام وتوفر الحقائب.',
      },
    };

    return dictionary[language][key as keyof typeof dictionary.en];
  }
}
