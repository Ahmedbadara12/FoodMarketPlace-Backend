import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../categories/entities/category.entity';
import { FoodItem } from '../food-items/entities/food-item.entity';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { MerchantStoresModule } from '../merchant-stores/merchant-stores.module';
import { SurpriseBag } from './entities/surprise-bag.entity';
import { SurpriseBagsController } from './surprise-bags.controller';
import { SurpriseBagsService } from './surprise-bags.service';

@Module({
  imports: [TypeOrmModule.forFeature([SurpriseBag, MerchantStore, Category, FoodItem]), MerchantStoresModule],
  controllers: [SurpriseBagsController],
  providers: [SurpriseBagsService],
  exports: [TypeOrmModule, SurpriseBagsService],
})
export class SurpriseBagsModule {}
