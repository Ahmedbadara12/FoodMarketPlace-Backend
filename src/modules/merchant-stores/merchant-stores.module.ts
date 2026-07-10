import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MerchantStore } from './entities/merchant-store.entity';

@Module({
  imports: [TypeOrmModule.forFeature([MerchantStore])],
  exports: [TypeOrmModule],
})
export class MerchantStoresModule {}
