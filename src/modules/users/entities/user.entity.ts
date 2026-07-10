import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MerchantStore } from '../../merchant-stores/entities/merchant-store.entity';
import { Cart } from '../../carts/entities/cart.entity';
import { Order } from '../../orders/entities/order.entity';
import { Payment } from '../../payments/entities/payment.entity';
import { Review } from '../../reviews/entities/review.entity';
import { UserRoleAssignment } from '../../rbac/entities/user-role-assignment.entity';

export enum UserRole {
  CONSUMER = 'consumer',
  MERCHANT = 'merchant',
  ADMIN = 'admin',
  SUPERADMIN = 'superadmin',
}

@Entity({ name: 'users' })
@Index('idx_users_email_unique', ['email'], { unique: true })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @Column({ type: 'varchar', length: 255, select: false })
  password!: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.CONSUMER,
  })
  role!: UserRole;

  @Column({ type: 'varchar', length: 32, nullable: true })
  phoneNumber!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  refreshTokenHash!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  passwordResetTokenHash!: string | null;

  @Column({ type: 'timestamptz', nullable: true, select: false })
  passwordResetExpiresAt!: Date | null;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;

  @OneToMany(() => MerchantStore, (store) => store.user)
  merchantStores!: MerchantStore[];

  @OneToMany(() => Cart, (cart) => cart.consumer)
  carts!: Cart[];

  @OneToMany(() => Order, (order) => order.consumer)
  orders!: Order[];

  @OneToMany(() => Payment, (payment) => payment.consumer)
  payments!: Payment[];

  @OneToMany(() => Review, (review) => review.consumer)
  reviews!: Review[];

  @OneToMany(() => UserRoleAssignment, (assignment) => assignment.user)
  roleAssignments!: UserRoleAssignment[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
