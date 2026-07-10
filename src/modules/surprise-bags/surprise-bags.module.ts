import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../categories/entities/category.entity';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { SurpriseBag } from './entities/surprise-bag.entity';
import { SurpriseBagsController } from './surprise-bags.controller';
import { SurpriseBagsService } from './surprise-bags.service';

@Module({
  imports: [TypeOrmModule.forFeature([SurpriseBag, MerchantStore, Category])],
  controllers: [SurpriseBagsController],
  providers: [SurpriseBagsService],
  exports: [TypeOrmModule, SurpriseBagsService],
})
export class SurpriseBagsModule {}
