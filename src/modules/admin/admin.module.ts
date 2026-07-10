import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MerchantStoresModule } from '../merchant-stores/merchant-stores.module';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { Order } from '../orders/entities/order.entity';
import { SurpriseBag } from '../surprise-bags/entities/surprise-bag.entity';
import { User } from '../users/entities/user.entity';
import { AdminController } from './admin.controller';
import { AdminDashboardService } from './admin-dashboard.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, MerchantStore, SurpriseBag, Order]),
    MerchantStoresModule,
  ],
  controllers: [AdminController],
  providers: [AdminDashboardService],
})
export class AdminModule {}
