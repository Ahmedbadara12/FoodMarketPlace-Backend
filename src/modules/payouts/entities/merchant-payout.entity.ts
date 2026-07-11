import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MerchantStore } from '../../merchant-stores/entities/merchant-store.entity';
import { User } from '../../users/entities/user.entity';
import { MerchantLedgerEntry } from './merchant-ledger-entry.entity';

export enum MerchantPayoutStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  PAID = 'paid',
  HELD = 'held',
  FAILED = 'failed',
}

@Entity({ name: 'merchant_payouts' })
@Index('idx_merchant_payouts_store_created_at', ['storeId', 'createdAt'])
@Index('idx_merchant_payouts_status_created_at', ['status', 'createdAt'])
export class MerchantPayout {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  storeId!: string;

  @ManyToOne(() => MerchantStore, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'storeId' })
  store!: MerchantStore;

  @Column({ type: 'uuid', nullable: true })
  approvedByUserId!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'approvedByUserId' })
  approvedBy!: User | null;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  amount!: string;

  @Column({ type: 'char', length: 3, default: 'EGP' })
  currency!: string;

  @Column({
    type: 'enum',
    enum: MerchantPayoutStatus,
    default: MerchantPayoutStatus.PENDING,
  })
  status!: MerchantPayoutStatus;

  @Column({ type: 'varchar', length: 32, default: 'weekly' })
  payoutFrequency!: string;

  @Column({ type: 'varchar', length: 32, default: 'bank_account' })
  destinationType!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  destinationMasked!: string | null;

  @Column({ type: 'text', nullable: true })
  note!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  paidAt!: Date | null;

  @OneToMany(() => MerchantLedgerEntry, (entry) => entry.payout)
  ledgerEntries!: MerchantLedgerEntry[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
