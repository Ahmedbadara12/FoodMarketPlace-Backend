import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../categories/entities/category.entity';
import { DiscoveryModule } from '../discovery/discovery.module';
import { MerchantStoresModule } from '../merchant-stores/merchant-stores.module';
import { Order } from '../orders/entities/order.entity';
import { Review } from '../reviews/entities/review.entity';
import { SurpriseBag } from '../surprise-bags/entities/surprise-bag.entity';
import { FrontendBffController } from './frontend-bff.controller';
import { FrontendBffService } from './frontend-bff.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Category, SurpriseBag, Order, Review]),
    DiscoveryModule,
    MerchantStoresModule,
  ],
  controllers: [FrontendBffController],
  providers: [FrontendBffService],
})
export class FrontendBffModule {}
