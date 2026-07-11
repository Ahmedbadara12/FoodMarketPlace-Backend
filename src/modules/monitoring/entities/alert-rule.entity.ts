import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'alert_rules' })
@Index('idx_alert_rules_key_unique', ['key'], { unique: true })
export class AlertRule {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 120 })
  key!: string;

  @Column({ type: 'varchar', length: 180 })
  name!: string;

  @Column({ type: 'varchar', length: 120 })
  metric!: string;

  @Column({ type: 'varchar', length: 16 })
  operator!: string;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  threshold!: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  escalationTarget!: string | null;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
