import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export enum AuditLogAction {
  AUTH_LOGIN = 'auth.login',
  AUTH_LOGOUT = 'auth.logout',
  USER_UPDATED = 'user.updated',
  STORE_UPDATED = 'store.updated',
  STORE_VERIFIED = 'store.verified',
  STORE_DELETED = 'store.deleted',
  PAYMENT_CONFIRMED = 'payment.confirmed',
  IMAGE_UPLOADED = 'image.uploaded',
}

export enum AuditLogResourceType {
  AUTH = 'auth',
  USER = 'user',
  STORE = 'store',
  PAYMENT = 'payment',
  UPLOAD = 'upload',
}

@Entity({ name: 'audit_logs' })
@Index('idx_audit_logs_actor_created_at', ['actorUserId', 'createdAt'])
@Index('idx_audit_logs_action_created_at', ['action', 'createdAt'])
@Index('idx_audit_logs_resource', ['resourceType', 'resourceId'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: true })
  actorUserId!: string | null;

  @Column({ type: 'enum', enum: AuditLogAction })
  action!: AuditLogAction;

  @Column({ type: 'enum', enum: AuditLogResourceType })
  resourceType!: AuditLogResourceType;

  @Column({ type: 'varchar', length: 160, nullable: true })
  resourceId!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  ipAddress!: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  userAgent!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
