import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobsModule } from '../jobs/jobs.module';
import { MerchantStoresModule } from '../merchant-stores/merchant-stores.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { Order } from '../orders/entities/order.entity';
import { OrderTrackingEvent } from './entities/order-tracking-event.entity';
import { PickupReminderJobHandler } from './handlers/pickup-reminder-job.handler';
import { LogisticsController } from './logistics.controller';
import { LogisticsService } from './logistics.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderTrackingEvent]),
    JobsModule,
    MerchantStoresModule,
    NotificationsModule,
  ],
  controllers: [LogisticsController],
  providers: [LogisticsService, PickupReminderJobHandler],
  exports: [LogisticsService],
})
export class LogisticsModule {}
