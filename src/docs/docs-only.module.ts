import { Module } from '@nestjs/common';
import {
  AuthDocsController,
  AdminDocsController,
  DiscoveryDocsController,
  MerchantStoresDocsController,
  OrdersDocsController,
  ReviewsDocsController,
  UsersDocsController,
  SurpriseBagsDocsController,
} from './docs-only.controller';

@Module({
  controllers: [
    AuthDocsController,
    MerchantStoresDocsController,
    SurpriseBagsDocsController,
    OrdersDocsController,
    ReviewsDocsController,
    UsersDocsController,
    AdminDocsController,
    DiscoveryDocsController,
  ],
})
export class DocsOnlyModule {}
