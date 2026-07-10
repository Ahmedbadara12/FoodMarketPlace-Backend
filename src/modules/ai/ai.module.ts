import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { Order } from '../orders/entities/order.entity';
import { AiAssistantService } from './ai-assistant.service';
import { AiController } from './ai.controller';
import { StoreAnalyticsService } from './store-analytics.service';

@Module({
  imports: [TypeOrmModule.forFeature([MerchantStore, Order])],
  controllers: [AiController],
  providers: [AiAssistantService, StoreAnalyticsService],
})
export class AiModule {}
