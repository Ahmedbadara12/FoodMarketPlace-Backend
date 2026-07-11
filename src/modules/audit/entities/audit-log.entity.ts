import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export enum AuditLogAction {
  AUTH_LOGIN = 'auth.login',
  AUTH_LOGOUT = 'auth.logout',
  AUTH_PASSWORD_CHANGED = 'auth.password_changed',
  AUTH_SESSIONS_REVOKED = 'auth.sessions_revoked',
  USER_CREATED = 'user.created',
  USER_UPDATED = 'user.updated',
  USER_DELETED = 'user.deleted',
  USER_ROLES_UPDATED = 'user.roles_updated',
  STORE_UPDATED = 'store.updated',
  STORE_VERIFIED = 'store.verified',
  STORE_DELETED = 'store.deleted',
  PAYMENT_CONFIRMED = 'payment.confirmed',
  IMAGE_UPLOADED = 'image.uploaded',
  MERCHANT_APPLICATION_CREATED = 'merchant_application.created',
  MERCHANT_APPLICATION_APPROVED = 'merchant_application.approved',
  MERCHANT_APPLICATION_REJECTED = 'merchant_application.rejected',
  RBAC_ROLE_CREATED = 'rbac.role_created',
  RBAC_ROLE_UPDATED = 'rbac.role_updated',
  RBAC_ROLE_DELETED = 'rbac.role_deleted',
  RBAC_ROLE_PERMISSIONS_UPDATED = 'rbac.role_permissions_updated',
  RBAC_PERMISSION_CREATED = 'rbac.permission_created',
  RBAC_PERMISSION_UPDATED = 'rbac.permission_updated',
  RBAC_PERMISSION_DELETED = 'rbac.permission_deleted',
}

export enum AuditLogResourceType {
  AUTH = 'auth',
  USER = 'user',
  STORE = 'store',
  PAYMENT = 'payment',
  UPLOAD = 'upload',
  MERCHANT_APPLICATION = 'merchant_application',
  RBAC_ROLE = 'rbac_role',
  RBAC_PERMISSION = 'rbac_permission',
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
