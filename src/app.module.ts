import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { type TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { AppCacheModule } from './common/cache/app-cache.module';
import { I18nModule } from './common/i18n/i18n.module';
import { databaseConfig } from './config/database.config';
import { validateEnvironment } from './config/env.validation';
import { AdminModule } from './modules/admin/admin.module';
import { AiModule } from './modules/ai/ai.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { CartsModule } from './modules/carts/carts.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { DiscoveryModule } from './modules/discovery/discovery.module';
import { FoodItemsModule } from './modules/food-items/food-items.module';
import { FrontendBffModule } from './modules/frontend-bff/frontend-bff.module';
import { HealthModule } from './modules/health/health.module';
import { ImpactModule } from './modules/impact/impact.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { LogisticsModule } from './modules/logistics/logistics.module';
import { MerchantApplicationsModule } from './modules/merchant-applications/merchant-applications.module';
import { MerchantStoresModule } from './modules/merchant-stores/merchant-stores.module';
import { MonitoringModule } from './modules/monitoring/monitoring.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { PayoutsModule } from './modules/payouts/payouts.module';
import { RbacModule } from './modules/rbac/rbac.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { LoyaltyModule } from './modules/loyalty/loyalty.module';
import { SurpriseBagsModule } from './modules/surprise-bags/surprise-bags.module';
import { SupportModule } from './modules/support/support.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
      load: [databaseConfig],
      validate: validateEnvironment,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService): TypeOrmModuleOptions =>
        configService.getOrThrow<TypeOrmModuleOptions>('database'),
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 120,
      },
    ]),
    ScheduleModule.forRoot(),
    AppCacheModule,
    AuditModule,
    I18nModule,
    HealthModule,
    ImpactModule,
    JobsModule,
    LogisticsModule,
    UsersModule,
    AuthModule,
    CartsModule,
    CategoriesModule,
    FoodItemsModule,
    FrontendBffModule,
    NotificationsModule,
    MerchantApplicationsModule,
    MerchantStoresModule,
    MonitoringModule,
    SurpriseBagsModule,
    OrdersModule,
    PaymentsModule,
    PayoutsModule,
    RbacModule,
    ReviewsModule,
    LoyaltyModule,
    AdminModule,
    DiscoveryModule,
    AiModule,
    SupportModule,
    UploadsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
