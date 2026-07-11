import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { MerchantStore } from '../../merchant-stores/entities/merchant-store.entity';
import { Order } from '../../orders/entities/order.entity';
import { MerchantPayout } from './merchant-payout.entity';

export enum MerchantLedgerEntryType {
  ORDER = 'order',
  REFUND = 'refund',
  ADJUSTMENT = 'adjustment',
  PENALTY = 'penalty',
  BONUS = 'bonus',
  PAYOUT = 'payout',
}

@Entity({ name: 'merchant_ledger_entries' })
@Index('idx_merchant_ledger_entries_store_created_at', ['storeId', 'createdAt'])
@Index('idx_merchant_ledger_entries_type_created_at', ['type', 'createdAt'])
export class MerchantLedgerEntry {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  storeId!: string;

  @ManyToOne(() => MerchantStore, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'storeId' })
  store!: MerchantStore;

  @Column({ type: 'uuid', nullable: true })
  orderId!: string | null;

  @ManyToOne(() => Order, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'orderId' })
  order!: Order | null;

  @Column({ type: 'uuid', nullable: true })
  payoutId!: string | null;

  @ManyToOne(() => MerchantPayout, (payout) => payout.ledgerEntries, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'payoutId' })
  payout!: MerchantPayout | null;

  @Column({
    type: 'enum',
    enum: MerchantLedgerEntryType,
  })
  type!: MerchantLedgerEntryType;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  amount!: string;

  @Column({ type: 'char', length: 3, default: 'EGP' })
  currency!: string;

  @Column({ type: 'varchar', length: 255 })
  description!: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
