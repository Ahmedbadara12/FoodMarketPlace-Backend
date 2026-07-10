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
import { FoodItem } from '../../food-items/entities/food-item.entity';
import { MerchantStore } from '../../merchant-stores/entities/merchant-store.entity';
import { SurpriseBag } from '../../surprise-bags/entities/surprise-bag.entity';

@Entity({ name: 'categories' })
@Index('idx_categories_store_id', ['storeId'])
@Index('idx_categories_store_name_unique', ['storeId', 'name'], { unique: true })
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'uuid' })
  storeId!: string;

  @ManyToOne(() => MerchantStore, (store) => store.categories, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'storeId' })
  store!: MerchantStore;

  @OneToMany(() => SurpriseBag, (bag) => bag.category)
  surpriseBags!: SurpriseBag[];

  @OneToMany(() => FoodItem, (item) => item.category)
  foodItems!: FoodItem[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
