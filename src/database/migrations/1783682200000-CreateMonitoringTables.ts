import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMonitoringTables1783682200000 implements MigrationInterface {
  name = 'CreateMonitoringTables1783682200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "system_incidents" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "title" character varying(180) NOT NULL,
        "summary" text NOT NULL,
        "severity" character varying CHECK ("severity" IN ('low', 'medium', 'high', 'critical')) NOT NULL DEFAULT 'medium',
        "status" character varying CHECK ("status" IN ('active', 'resolved')) NOT NULL DEFAULT 'active',
        "impactedModules" jsonb,
        "resolutionNote" text,
        "resolvedAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_system_incidents_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "idx_system_incidents_status_created_at" ON "system_incidents" ("status", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_system_incidents_severity_created_at" ON "system_incidents" ("severity", "createdAt")`);

    await queryRunner.query(`
      CREATE TABLE "alert_rules" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "key" character varying(120) NOT NULL,
        "name" character varying(180) NOT NULL,
        "metric" character varying(120) NOT NULL,
        "operator" character varying(16) NOT NULL,
        "threshold" numeric(12,2) NOT NULL,
        "escalationTarget" character varying(120),
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_alert_rules_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "idx_alert_rules_key_unique" ON "alert_rules" ("key")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_alert_rules_key_unique"`);
    await queryRunner.query(`DROP TABLE "alert_rules"`);
    await queryRunner.query(`DROP INDEX "public"."idx_system_incidents_severity_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_system_incidents_status_created_at"`);
    await queryRunner.query(`DROP TABLE "system_incidents"`);
  }
}
