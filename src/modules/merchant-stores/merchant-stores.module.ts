import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../orders/entities/order.entity';
import { MerchantStore } from './entities/merchant-store.entity';
import { MerchantStoresController } from './merchant-stores.controller';
import { MerchantStoresService } from './merchant-stores.service';

@Module({
  imports: [TypeOrmModule.forFeature([MerchantStore, Order])],
  controllers: [MerchantStoresController],
  providers: [MerchantStoresService],
  exports: [TypeOrmModule, MerchantStoresService],
})
export class MerchantStoresModule {}
