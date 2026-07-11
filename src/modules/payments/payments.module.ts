import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogisticsModule } from '../logistics/logistics.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { Order } from '../orders/entities/order.entity';
import { Payment } from './entities/payment.entity';
import { PaymobService } from './paymob/paymob.service';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

@Module({
  imports: [TypeOrmModule.forFeature([Payment, Order]), NotificationsModule, LogisticsModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, PaymobService],
  exports: [TypeOrmModule, PaymentsService, PaymobService],
})
export class PaymentsModule {}
