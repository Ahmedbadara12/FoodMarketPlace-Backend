import { Module } from '@nestjs/common';
import {
  AuthDocsController,
  AiDocsController,
  AdminDocsController,
  AuditDocsController,
  CartsDocsController,
  CategoriesDocsController,
  FoodItemsDocsController,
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
    AuditDocsController,
    AiDocsController,
    AuthDocsController,
    CartsDocsController,
    CategoriesDocsController,
    FoodItemsDocsController,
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
