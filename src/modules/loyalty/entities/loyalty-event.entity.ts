import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Order } from '../../orders/entities/order.entity';
import { User } from '../../users/entities/user.entity';
import { LoyaltyAccount } from './loyalty-account.entity';

export enum LoyaltyEventType {
  EARNED = 'earned',
  REDEEMED = 'redeemed',
  ADJUSTED = 'adjusted',
  EXPIRED = 'expired',
  REFERRAL = 'referral',
}

@Entity({ name: 'loyalty_events' })
@Index('idx_loyalty_events_account_created_at', ['accountId', 'createdAt'])
@Index('idx_loyalty_events_type_created_at', ['type', 'createdAt'])
export class LoyaltyEvent {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  accountId!: string;

  @ManyToOne(() => LoyaltyAccount, (account) => account.events, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'accountId' })
  account!: LoyaltyAccount;

  @Column({ type: 'uuid', nullable: true })
  orderId!: string | null;

  @ManyToOne(() => Order, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'orderId' })
  order!: Order | null;

  @Column({ type: 'uuid', nullable: true })
  actorUserId!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'actorUserId' })
  actor!: User | null;

  @Column({
    type: 'enum',
    enum: LoyaltyEventType,
  })
  type!: LoyaltyEventType;

  @Column({ type: 'int' })
  points!: number;

  @Column({ type: 'varchar', length: 255 })
  description!: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
