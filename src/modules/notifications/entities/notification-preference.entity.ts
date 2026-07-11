import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity({ name: 'notification_preferences' })
@Index('idx_notification_preferences_user_id_unique', ['userId'], { unique: true })
export class NotificationPreference {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  userId!: string;

  @OneToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'boolean', default: true })
  orderUpdatesPush!: boolean;

  @Column({ type: 'boolean', default: true })
  pickupRemindersPush!: boolean;

  @Column({ type: 'boolean', default: true })
  supportRepliesPush!: boolean;

  @Column({ type: 'boolean', default: true })
  rewardActivityPush!: boolean;

  @Column({ type: 'boolean', default: true })
  referralUpdatesPush!: boolean;

  @Column({ type: 'boolean', default: false })
  promotionsPush!: boolean;

  @Column({ type: 'boolean', default: false })
  orderUpdatesSms!: boolean;

  @Column({ type: 'boolean', default: false })
  supportRepliesSms!: boolean;

  @Column({ type: 'boolean', default: false })
  promotionsSms!: boolean;

  @Column({ type: 'boolean', default: true })
  orderUpdatesEmail!: boolean;

  @Column({ type: 'boolean', default: true })
  supportRepliesEmail!: boolean;

  @Column({ type: 'boolean', default: false })
  promotionsEmail!: boolean;

  @Column({ type: 'varchar', length: 5, nullable: true })
  quietHoursStart!: string | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  quietHoursEnd!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
