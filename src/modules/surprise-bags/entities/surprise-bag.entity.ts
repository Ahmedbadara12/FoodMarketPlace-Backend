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
import { Category } from '../../categories/entities/category.entity';
import { FoodItem } from '../../food-items/entities/food-item.entity';
import { MerchantStore } from '../../merchant-stores/entities/merchant-store.entity';
import { Order } from '../../orders/entities/order.entity';

export enum SurpriseBagStatus {
  ACTIVE = 'active',
  SOLD_OUT = 'sold_out',
  EXPIRED = 'expired',
}

@Entity({ name: 'surprise_bags' })
@Index('idx_surprise_bags_store_id', ['storeId'])
@Index('idx_surprise_bags_category_id', ['categoryId'])
@Index('idx_surprise_bags_item_id', ['itemId'])
@Index('idx_surprise_bags_status_expiration', ['status', 'expirationTime'])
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

  @Column({ type: 'uuid' })
  categoryId!: string;

  @ManyToOne(() => Category, (category) => category.surpriseBags, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'categoryId' })
  category!: Category;

  @Column({ type: 'uuid', nullable: true })
  itemId!: string | null;

  @ManyToOne(() => FoodItem, (item) => item.surpriseBags, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'itemId' })
  item!: FoodItem | null;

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
