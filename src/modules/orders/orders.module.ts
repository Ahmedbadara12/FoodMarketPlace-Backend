import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MerchantStoresModule } from '../merchant-stores/merchant-stores.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { Payment } from '../payments/entities/payment.entity';
import { Order } from './entities/order.entity';
import { OrdersController } from './orders.controller';
import { OrdersExpirationService } from './orders-expiration.service';
import { OrdersService } from './orders.service';

@Module({
  imports: [TypeOrmModule.forFeature([Order, Payment]), MerchantStoresModule, NotificationsModule],
  controllers: [OrdersController],
  providers: [OrdersService, OrdersExpirationService],
  exports: [TypeOrmModule, OrdersService, OrdersExpirationService],
})
export class OrdersModule {}
