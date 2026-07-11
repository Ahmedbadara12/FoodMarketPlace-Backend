import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'notification_templates' })
@Index('idx_notification_templates_key_unique', ['key'], { unique: true })
export class NotificationTemplate {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 120 })
  key!: string;

  @Column({ type: 'varchar', length: 160 })
  name!: string;

  @Column({ type: 'varchar', length: 32 })
  category!: string;

  @Column({ type: 'varchar', length: 32 })
  channel!: string;

  @Column({ type: 'varchar', length: 180 })
  titleEn!: string;

  @Column({ type: 'varchar', length: 180 })
  titleAr!: string;

  @Column({ type: 'text' })
  bodyEn!: string;

  @Column({ type: 'text' })
  bodyAr!: string;

  @Column({ type: 'jsonb', nullable: true })
  variables!: string[] | null;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
