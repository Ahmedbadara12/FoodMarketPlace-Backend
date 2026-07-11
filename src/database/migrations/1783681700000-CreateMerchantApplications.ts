import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMerchantApplications1783681700000 implements MigrationInterface {
  name = 'CreateMerchantApplications1783681700000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'merchant_application.created'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'merchant_application.approved'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'merchant_application.rejected'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."audit_logs_resourcetype_enum" ADD VALUE IF NOT EXISTS 'merchant_application'`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."merchant_applications_status_enum" AS ENUM('pending', 'approved', 'rejected')`,
    );
    await queryRunner.query(`
      CREATE TABLE "merchant_applications" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "storeName" character varying(160) NOT NULL,
        "logoUrl" character varying(500),
        "latitude" double precision NOT NULL,
        "longitude" double precision NOT NULL,
        "address" text NOT NULL,
        "pickupStart" time NOT NULL,
        "pickupEnd" time NOT NULL,
        "message" text,
        "status" "public"."merchant_applications_status_enum" NOT NULL DEFAULT 'pending',
        "reviewedById" uuid,
        "reviewedAt" TIMESTAMP WITH TIME ZONE,
        "adminNote" text,
        "storeId" uuid,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_merchant_applications_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_merchant_applications_user_status" ON "merchant_applications" ("userId", "status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_merchant_applications_status_created_at" ON "merchant_applications" ("status", "createdAt")`,
    );
    await queryRunner.query(
      `ALTER TABLE "merchant_applications" ADD CONSTRAINT "FK_merchant_applications_user_id" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "merchant_applications" ADD CONSTRAINT "FK_merchant_applications_reviewed_by_id" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "merchant_applications" ADD CONSTRAINT "FK_merchant_applications_store_id" FOREIGN KEY ("storeId") REFERENCES "merchant_stores"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "merchant_applications" DROP CONSTRAINT "FK_merchant_applications_store_id"`);
    await queryRunner.query(
      `ALTER TABLE "merchant_applications" DROP CONSTRAINT "FK_merchant_applications_reviewed_by_id"`,
    );
    await queryRunner.query(`ALTER TABLE "merchant_applications" DROP CONSTRAINT "FK_merchant_applications_user_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_merchant_applications_status_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_merchant_applications_user_status"`);
    await queryRunner.query(`DROP TABLE "merchant_applications"`);
    await queryRunner.query(`DROP TYPE "public"."merchant_applications_status_enum"`);
  }
}
