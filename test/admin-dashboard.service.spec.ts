import { Repository } from 'typeorm';
import { AdminDashboardService } from '../src/modules/admin/admin-dashboard.service';
import { MerchantStore } from '../src/modules/merchant-stores/entities/merchant-store.entity';
import { Order, OrderStatus } from '../src/modules/orders/entities/order.entity';
import { SurpriseBag, SurpriseBagStatus } from '../src/modules/surprise-bags/entities/surprise-bag.entity';
import { User } from '../src/modules/users/entities/user.entity';

describe('AdminDashboardService', () => {
  let usersRepository: { count: jest.Mock };
  let storesRepository: { count: jest.Mock };
  let bagsRepository: { count: jest.Mock };
  let ordersRepository: { count: jest.Mock; createQueryBuilder: jest.Mock };
  let service: AdminDashboardService;

  beforeEach(() => {
    usersRepository = { count: jest.fn().mockResolvedValue(10) };
    storesRepository = { count: jest.fn().mockResolvedValue(3) };
    bagsRepository = { count: jest.fn().mockResolvedValue(7) };
    ordersRepository = {
      count: jest.fn().mockResolvedValue(12),
      createQueryBuilder: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({ total: '950.50' }),
      }),
    };
    service = new AdminDashboardService(
      usersRepository as unknown as Repository<User>,
      storesRepository as unknown as Repository<MerchantStore>,
      bagsRepository as unknown as Repository<SurpriseBag>,
      ordersRepository as unknown as Repository<Order>,
    );
  });

  it('returns aggregate metrics for the admin dashboard', async () => {
    await expect(service.getSummary()).resolves.toEqual({
      users: { total: 10 },
      stores: { total: 3, pendingVerification: 3 },
      surpriseBags: { total: 7, active: 7 },
      orders: { total: 12, paid: 12, grossRevenue: '950.50' },
    });

    expect(storesRepository.count).toHaveBeenCalledWith({ where: { isVerified: false } });
    expect(bagsRepository.count).toHaveBeenCalledWith({ where: { status: SurpriseBagStatus.ACTIVE } });
    expect(ordersRepository.count).toHaveBeenCalledWith({ where: { status: OrderStatus.PAID } });
  });
});
