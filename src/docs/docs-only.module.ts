import { Module } from '@nestjs/common';
import {
  AuthDocsController,
  AdminDocsController,
  CartsDocsController,
  DiscoveryDocsController,
  MerchantStoresDocsController,
  OrdersDocsController,
  PaymentsDocsController,
  ReviewsDocsController,
  UsersDocsController,
  HealthDocsController,
  SurpriseBagsDocsController,
} from './docs-only.controller';

@Module({
  controllers: [
    HealthDocsController,
    AuthDocsController,
    CartsDocsController,
    MerchantStoresDocsController,
    SurpriseBagsDocsController,
    OrdersDocsController,
    PaymentsDocsController,
    ReviewsDocsController,
    UsersDocsController,
    AdminDocsController,
    DiscoveryDocsController,
  ],
})
export class DocsOnlyModule {}
