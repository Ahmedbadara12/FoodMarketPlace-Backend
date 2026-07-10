import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../categories/entities/category.entity';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { MerchantStoresModule } from '../merchant-stores/merchant-stores.module';
import { FoodItem } from './entities/food-item.entity';
import { FoodItemsController } from './food-items.controller';
import { FoodItemsService } from './food-items.service';

@Module({
  imports: [TypeOrmModule.forFeature([FoodItem, MerchantStore, Category]), MerchantStoresModule],
  controllers: [FoodItemsController],
  providers: [FoodItemsService],
  exports: [TypeOrmModule, FoodItemsService],
})
export class FoodItemsModule {}
