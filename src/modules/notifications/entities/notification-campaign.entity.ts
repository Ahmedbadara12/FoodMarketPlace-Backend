import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum NotificationCampaignStatus {
  DRAFT = 'draft',
  SCHEDULED = 'scheduled',
  SENT = 'sent',
  CANCELLED = 'cancelled',
}

@Entity({ name: 'notification_campaigns' })
@Index('idx_notification_campaigns_status_created_at', ['status', 'createdAt'])
export class NotificationCampaign {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 180 })
  name!: string;

  @Column({ type: 'varchar', length: 32 })
  channel!: string;

  @Column({ type: 'varchar', length: 32 })
  category!: string;

  @Column({
    type: 'enum',
    enum: NotificationCampaignStatus,
    default: NotificationCampaignStatus.DRAFT,
  })
  status!: NotificationCampaignStatus;

  @Column({ type: 'varchar', length: 180 })
  titleEn!: string;

  @Column({ type: 'varchar', length: 180 })
  titleAr!: string;

  @Column({ type: 'text' })
  bodyEn!: string;

  @Column({ type: 'text' })
  bodyAr!: string;

  @Column({ type: 'jsonb', nullable: true })
  audienceRules!: Record<string, unknown> | null;

  @Column({ type: 'timestamptz', nullable: true })
  scheduledFor!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  sentAt!: Date | null;

  @Column({ type: 'uuid', nullable: true })
  createdByUserId!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'createdByUserId' })
  createdBy!: User | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
