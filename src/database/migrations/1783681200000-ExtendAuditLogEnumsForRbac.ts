import { MigrationInterface, QueryRunner } from 'typeorm';

export class ExtendAuditLogEnumsForRbac1783681200000 implements MigrationInterface {
  name = 'ExtendAuditLogEnumsForRbac1783681200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'user.created'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'user.deleted'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'user.roles_updated'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'rbac.role_created'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'rbac.role_updated'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'rbac.role_deleted'`);
    await queryRunner.query(
      `ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'rbac.role_permissions_updated'`,
    );
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'rbac.permission_created'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'rbac.permission_updated'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'rbac.permission_deleted'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_resourcetype_enum" ADD VALUE IF NOT EXISTS 'rbac_role'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_resourcetype_enum" ADD VALUE IF NOT EXISTS 'rbac_permission'`);
  }

  public async down(): Promise<void> {
    // PostgreSQL cannot drop enum values safely without recreating the enum type.
  }
}
