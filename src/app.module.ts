import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { type TypeOrmModuleOptions } from '@nestjs/typeorm';
import { I18nModule } from './common/i18n/i18n.module';
import { databaseConfig } from './config/database.config';
import { AdminModule } from './modules/admin/admin.module';
import { AuthModule } from './modules/auth/auth.module';
import { DiscoveryModule } from './modules/discovery/discovery.module';
import { MerchantStoresModule } from './modules/merchant-stores/merchant-stores.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { SurpriseBagsModule } from './modules/surprise-bags/surprise-bags.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
      load: [databaseConfig],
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
    I18nModule,
    UsersModule,
    AuthModule,
    MerchantStoresModule,
    SurpriseBagsModule,
    OrdersModule,
    ReviewsModule,
    AdminModule,
    DiscoveryModule,
  ],
})
export class AppModule {}
