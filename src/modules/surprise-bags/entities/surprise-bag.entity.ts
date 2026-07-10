import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { MerchantStore } from '../../merchant-stores/entities/merchant-store.entity';
import { Order } from '../../orders/entities/order.entity';

export enum SurpriseBagCategory {
  BAKERY = 'bakery',
  MEALS = 'meals',
  VEGETARIAN = 'vegetarian',
  DESSERTS = 'desserts',
}

export enum SurpriseBagStatus {
  ACTIVE = 'active',
  SOLD_OUT = 'sold_out',
  EXPIRED = 'expired',
}

@Entity({ name: 'surprise_bags' })
@Index('idx_surprise_bags_store_id', ['storeId'])
@Index('idx_surprise_bags_status_expiration', ['status', 'expirationTime'])
@Index('idx_surprise_bags_category', ['category'])
export class SurpriseBag {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  storeId!: string;

  @ManyToOne(() => MerchantStore, (store) => store.surpriseBags, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'storeId' })
  store!: MerchantStore;

  @Column({ type: 'varchar', length: 160 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  imageUrl!: string | null;

  @Column({
    type: 'enum',
    enum: SurpriseBagCategory,
  })
  category!: SurpriseBagCategory;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  originalPrice!: string;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  discountedPrice!: string;

  @Column({ type: 'int', default: 0 })
  availableQuantity!: number;

  @Column({
    type: 'enum',
    enum: SurpriseBagStatus,
    default: SurpriseBagStatus.ACTIVE,
  })
  status!: SurpriseBagStatus;

  @OneToMany(() => Order, (order) => order.bag)
  orders!: Order[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @Column({ type: 'timestamptz' })
  expirationTime!: Date;
}
