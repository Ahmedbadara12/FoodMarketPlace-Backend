import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { SurpriseBag } from './entities/surprise-bag.entity';
import { SurpriseBagsController } from './surprise-bags.controller';
import { SurpriseBagsService } from './surprise-bags.service';

@Module({
  imports: [TypeOrmModule.forFeature([SurpriseBag, MerchantStore])],
  controllers: [SurpriseBagsController],
  providers: [SurpriseBagsService],
  exports: [TypeOrmModule, SurpriseBagsService],
})
export class SurpriseBagsModule {}
