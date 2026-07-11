import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { LoyaltyEvent } from './loyalty-event.entity';

export enum LoyaltyTier {
  STARTER = 'starter',
  SAVER = 'saver',
  HERO = 'hero',
}

@Entity({ name: 'loyalty_accounts' })
@Index('idx_loyalty_accounts_user_id_unique', ['userId'], { unique: true })
export class LoyaltyAccount {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  userId!: string;

  @OneToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'int', default: 0 })
  pointsBalance!: number;

  @Column({
    type: 'enum',
    enum: LoyaltyTier,
    default: LoyaltyTier.STARTER,
  })
  tier!: LoyaltyTier;

  @Column({ type: 'varchar', length: 32, nullable: true })
  referralCode!: string | null;

  @OneToMany(() => LoyaltyEvent, (event) => event.account)
  events!: LoyaltyEvent[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
