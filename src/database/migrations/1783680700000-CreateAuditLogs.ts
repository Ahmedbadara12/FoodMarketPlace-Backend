import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAuditLogs1783680700000 implements MigrationInterface {
  name = 'CreateAuditLogs1783680700000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."audit_logs_action_enum" AS ENUM('auth.login', 'auth.logout', 'user.updated', 'store.updated', 'store.verified', 'store.deleted', 'payment.confirmed', 'image.uploaded')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."audit_logs_resourcetype_enum" AS ENUM('auth', 'user', 'store', 'payment', 'upload')`,
    );
    await queryRunner.query(
      `CREATE TABLE "audit_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "actorUserId" uuid, "action" "public"."audit_logs_action_enum" NOT NULL, "resourceType" "public"."audit_logs_resourcetype_enum" NOT NULL, "resourceId" character varying(160), "metadata" jsonb, "ipAddress" character varying(80), "userAgent" character varying(500), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_audit_logs_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_audit_logs_actor_created_at" ON "audit_logs" ("actorUserId", "createdAt")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_audit_logs_action_created_at" ON "audit_logs" ("action", "createdAt")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_audit_logs_resource" ON "audit_logs" ("resourceType", "resourceId")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_audit_logs_resource"`);
    await queryRunner.query(`DROP INDEX "public"."idx_audit_logs_action_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_audit_logs_actor_created_at"`);
    await queryRunner.query(`DROP TABLE "audit_logs"`);
    await queryRunner.query(`DROP TYPE "public"."audit_logs_resourcetype_enum"`);
    await queryRunner.query(`DROP TYPE "public"."audit_logs_action_enum"`);
  }
}
