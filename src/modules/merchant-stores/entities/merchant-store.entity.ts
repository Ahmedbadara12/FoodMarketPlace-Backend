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
import { Order } from '../../orders/entities/order.entity';
import { SurpriseBag } from '../../surprise-bags/entities/surprise-bag.entity';
import { User } from '../../users/entities/user.entity';

@Entity({ name: 'merchant_stores' })
@Index('idx_merchant_stores_user_id', ['userId'])
@Index('idx_merchant_stores_latitude_longitude', ['latitude', 'longitude'])
@Index('idx_merchant_stores_verified', ['isVerified'])
export class MerchantStore {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.merchantStores, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'varchar', length: 160 })
  storeName!: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  logoUrl!: string | null;

  @Column({ type: 'double precision' })
  latitude!: number;

  @Column({ type: 'double precision' })
  longitude!: number;

  @Column({ type: 'text' })
  address!: string;

  @Column({ type: 'boolean', default: false })
  isVerified!: boolean;

  @Column({ type: 'time' })
  pickupStart!: string;

  @Column({ type: 'time' })
  pickupEnd!: string;

  @OneToMany(() => SurpriseBag, (bag) => bag.store)
  surpriseBags!: SurpriseBag[];

  @OneToMany(() => Category, (category) => category.store)
  categories!: Category[];

  @OneToMany(() => FoodItem, (item) => item.store)
  foodItems!: FoodItem[];

  @OneToMany(() => Order, (order) => order.store)
  orders!: Order[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
