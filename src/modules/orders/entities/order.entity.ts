import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { MerchantStore } from '../../merchant-stores/entities/merchant-store.entity';
import { Review } from '../../reviews/entities/review.entity';
import { SurpriseBag } from '../../surprise-bags/entities/surprise-bag.entity';
import { User } from '../../users/entities/user.entity';
import { Payment } from '../../payments/entities/payment.entity';

export enum OrderStatus {
  PENDING = 'pending',
  PAID = 'paid',
  CLAIMED = 'claimed',
  CANCELLED = 'cancelled',
}

@Entity({ name: 'orders' })
@Index('idx_orders_consumer_id', ['consumerId'])
@Index('idx_orders_bag_id', ['bagId'])
@Index('idx_orders_store_id', ['storeId'])
@Index('idx_orders_status_created_at', ['status', 'createdAt'])
@Index('idx_orders_status_expires_at', ['status', 'expiresAt'])
@Index('idx_orders_qr_code_secret_unique', ['qrCodeSecret'], { unique: true })
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  consumerId!: string;

  @ManyToOne(() => User, (user) => user.orders, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'consumerId' })
  consumer!: User;

  @Column({ type: 'uuid' })
  bagId!: string;

  @ManyToOne(() => SurpriseBag, (bag) => bag.orders, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'bagId' })
  bag!: SurpriseBag;

  @Column({ type: 'uuid' })
  storeId!: string;

  @ManyToOne(() => MerchantStore, (store) => store.orders, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'storeId' })
  store!: MerchantStore;

  @Column({ type: 'int' })
  quantity!: number;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  totalAmount!: string;

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  status!: OrderStatus;

  @Column({ type: 'varchar', length: 128 })
  qrCodeSecret!: string;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt!: Date | null;

  @OneToOne(() => Review, (review) => review.order)
  review!: Review | null;

  @OneToOne(() => Payment, (payment) => payment.order)
  payment!: Payment | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
