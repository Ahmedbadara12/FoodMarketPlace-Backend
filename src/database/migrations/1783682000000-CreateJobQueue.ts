import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateJobQueue1783682000000 implements MigrationInterface {
  name = 'CreateJobQueue1783682000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "job_queue" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "type" character varying(120) NOT NULL,
        "status" character varying CHECK ("status" IN ('pending', 'running', 'completed', 'failed', 'cancelled')) NOT NULL DEFAULT 'pending',
        "payload" jsonb NOT NULL,
        "attempts" integer NOT NULL DEFAULT 0,
        "maxAttempts" integer NOT NULL DEFAULT 3,
        "runAt" TIMESTAMP WITH TIME ZONE NOT NULL,
        "lockedAt" TIMESTAMP WITH TIME ZONE,
        "completedAt" TIMESTAMP WITH TIME ZONE,
        "lastError" character varying(500),
        "dedupeKey" character varying(120),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_job_queue_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "idx_job_queue_status_runat" ON "job_queue" ("status", "runAt")`);
    await queryRunner.query(`CREATE INDEX "idx_job_queue_type_createdat" ON "job_queue" ("type", "createdAt")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_job_queue_type_createdat"`);
    await queryRunner.query(`DROP INDEX "public"."idx_job_queue_status_runat"`);
    await queryRunner.query(`DROP TABLE "job_queue"`);
  }
}
