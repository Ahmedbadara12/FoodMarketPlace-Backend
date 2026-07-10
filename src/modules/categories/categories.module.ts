import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FoodItem } from '../food-items/entities/food-item.entity';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { MerchantStoresModule } from '../merchant-stores/merchant-stores.module';
import { SurpriseBag } from '../surprise-bags/entities/surprise-bag.entity';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';
import { Category } from './entities/category.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Category, MerchantStore, SurpriseBag, FoodItem]), MerchantStoresModule],
  controllers: [CategoriesController],
  providers: [CategoriesService],
  exports: [TypeOrmModule, CategoriesService],
})
export class CategoriesModule {}
