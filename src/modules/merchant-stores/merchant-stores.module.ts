import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../orders/entities/order.entity';
import { User } from '../users/entities/user.entity';
import { MerchantStore } from './entities/merchant-store.entity';
import { StoreStaff } from './entities/store-staff.entity';
import { MerchantStoresController } from './merchant-stores.controller';
import { MerchantStoresService } from './merchant-stores.service';
import { StoreStaffService } from './store-staff.service';

@Module({
  imports: [TypeOrmModule.forFeature([MerchantStore, Order, StoreStaff, User])],
  controllers: [MerchantStoresController],
  providers: [MerchantStoresService, StoreStaffService],
  exports: [TypeOrmModule, MerchantStoresService, StoreStaffService],
})
export class MerchantStoresModule {}
