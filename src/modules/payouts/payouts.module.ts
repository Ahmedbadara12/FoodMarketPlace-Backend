import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { MerchantLedgerEntry } from './entities/merchant-ledger-entry.entity';
import { MerchantPayout } from './entities/merchant-payout.entity';
import { PayoutsController } from './payouts.controller';
import { PayoutsService } from './payouts.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([MerchantPayout, MerchantLedgerEntry, MerchantStore]),
    AuditModule,
  ],
  controllers: [PayoutsController],
  providers: [PayoutsService],
  exports: [PayoutsService],
})
export class PayoutsModule {}
