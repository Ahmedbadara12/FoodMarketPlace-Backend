import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { SurpriseBag } from '../../surprise-bags/entities/surprise-bag.entity';
import { Cart } from './cart.entity';

@Entity({ name: 'cart_items' })
@Index('idx_cart_items_cart_id', ['cartId'])
@Index('idx_cart_items_bag_id', ['bagId'])
@Index('idx_cart_items_cart_bag_unique', ['cartId', 'bagId'], { unique: true })
export class CartItem {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  cartId!: string;

  @ManyToOne(() => Cart, (cart) => cart.items, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'cartId' })
  cart!: Cart;

  @Column({ type: 'uuid' })
  bagId!: string;

  @ManyToOne(() => SurpriseBag, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bagId' })
  bag!: SurpriseBag;

  @Column({ type: 'int' })
  quantity!: number;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  unitPriceSnapshot!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
