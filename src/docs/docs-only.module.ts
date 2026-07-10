import { Module } from '@nestjs/common';
import {
  AuthDocsController,
  AiDocsController,
  AdminDocsController,
  CartsDocsController,
  DiscoveryDocsController,
  MerchantStoresDocsController,
  OrdersDocsController,
  PaymentsDocsController,
  ReviewsDocsController,
  UsersDocsController,
  HealthDocsController,
  UploadsDocsController,
  SurpriseBagsDocsController,
} from './docs-only.controller';

@Module({
  controllers: [
    HealthDocsController,
    UploadsDocsController,
    AiDocsController,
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
