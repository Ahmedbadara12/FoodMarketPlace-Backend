import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { Order, OrderStatus } from '../orders/entities/order.entity';
import { SurpriseBag, SurpriseBagStatus } from '../surprise-bags/entities/surprise-bag.entity';
import { User } from '../users/entities/user.entity';
import { AdminDashboardSummary } from './interfaces/admin-dashboard-summary.interface';

@Injectable()
export class AdminDashboardService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(MerchantStore)
    private readonly storesRepository: Repository<MerchantStore>,
    @InjectRepository(SurpriseBag)
    private readonly bagsRepository: Repository<SurpriseBag>,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
  ) {}

  async getSummary(): Promise<AdminDashboardSummary> {
    const [
      totalUsers,
      totalStores,
      pendingStores,
      totalBags,
      activeBags,
      totalOrders,
      paidOrders,
      revenue,
    ] = await Promise.all([
      this.usersRepository.count(),
      this.storesRepository.count(),
      this.storesRepository.count({ where: { isVerified: false } }),
      this.bagsRepository.count(),
      this.bagsRepository.count({ where: { status: SurpriseBagStatus.ACTIVE } }),
      this.ordersRepository.count(),
      this.ordersRepository.count({ where: { status: OrderStatus.PAID } }),
      this.ordersRepository
        .createQueryBuilder('order')
        .select('COALESCE(SUM(order.totalAmount), 0)', 'total')
        .getRawOne<{ total: string | null }>(),
    ]);

    return {
      users: { total: totalUsers },
      stores: { total: totalStores, pendingVerification: pendingStores },
      surpriseBags: { total: totalBags, active: activeBags },
      orders: {
        total: totalOrders,
        paid: paidOrders,
        grossRevenue: revenue?.total ?? '0.00',
      },
    };
  }
}
