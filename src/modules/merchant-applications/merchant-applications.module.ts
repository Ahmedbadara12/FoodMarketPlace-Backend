import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { User } from '../users/entities/user.entity';
import { MerchantApplication } from './entities/merchant-application.entity';
import { MerchantApplicationsController } from './merchant-applications.controller';
import { MerchantApplicationsService } from './merchant-applications.service';

@Module({
  imports: [TypeOrmModule.forFeature([MerchantApplication, User, MerchantStore])],
  controllers: [MerchantApplicationsController],
  providers: [MerchantApplicationsService],
  exports: [MerchantApplicationsService],
})
export class MerchantApplicationsModule {}
