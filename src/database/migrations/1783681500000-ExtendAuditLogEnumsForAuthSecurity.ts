import { MigrationInterface, QueryRunner } from 'typeorm';

export class ExtendAuditLogEnumsForAuthSecurity1783681500000 implements MigrationInterface {
  name = 'ExtendAuditLogEnumsForAuthSecurity1783681500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'auth.password_changed'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'auth.sessions_revoked'`);
  }

  public async down(): Promise<void> {
    // PostgreSQL cannot drop enum values safely without recreating the enum type.
  }
}
