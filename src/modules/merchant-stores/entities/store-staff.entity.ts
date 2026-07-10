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
import { User } from '../../users/entities/user.entity';
import { MerchantStore } from './merchant-store.entity';

export enum StoreStaffRole {
  MANAGER = 'manager',
  CASHIER = 'cashier',
  VIEWER = 'viewer',
}

@Entity({ name: 'store_staff' })
@Index('idx_store_staff_store_user_unique', ['storeId', 'userId'], { unique: true })
@Index('idx_store_staff_user_active', ['userId', 'isActive'])
export class StoreStaff {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  storeId!: string;

  @Column({ type: 'uuid' })
  userId!: string;

  @Column({ type: 'enum', enum: StoreStaffRole })
  role!: StoreStaffRole;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @ManyToOne(() => MerchantStore, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'storeId' })
  store!: MerchantStore;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
