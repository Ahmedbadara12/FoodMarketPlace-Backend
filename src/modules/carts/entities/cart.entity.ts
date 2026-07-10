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
import { CartItem } from './cart-item.entity';

export enum CartStatus {
  ACTIVE = 'active',
}

@Entity({ name: 'carts' })
@Index('idx_carts_consumer_active_unique', ['consumerId'], {
  unique: true,
  where: `"status" = 'active'`,
})
@Index('idx_carts_store_id', ['storeId'])
export class Cart {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  consumerId!: string;

  @ManyToOne(() => User, (user) => user.carts, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'consumerId' })
  consumer!: User;

  @Column({ type: 'uuid', nullable: true })
  storeId!: string | null;

  @ManyToOne(() => MerchantStore, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'storeId' })
  store!: MerchantStore | null;

  @Column({
    type: 'enum',
    enum: CartStatus,
    default: CartStatus.ACTIVE,
  })
  status!: CartStatus;

  @OneToMany(() => CartItem, (item) => item.cart)
  items!: CartItem[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
