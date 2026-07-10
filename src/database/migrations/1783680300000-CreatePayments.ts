import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePayments1783680300000 implements MigrationInterface {
  name = 'CreatePayments1783680300000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."payments_provider_enum" AS ENUM('manual', 'paymob', 'fawry', 'stripe')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."payments_status_enum" AS ENUM('pending', 'paid', 'failed', 'refunded', 'cancelled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "payments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orderId" uuid NOT NULL, "consumerId" uuid NOT NULL, "provider" "public"."payments_provider_enum" NOT NULL DEFAULT 'manual', "status" "public"."payments_status_enum" NOT NULL DEFAULT 'pending', "amount" numeric(10,2) NOT NULL, "currency" character(3) NOT NULL DEFAULT 'EGP', "providerReference" character varying(160), "metadata" jsonb, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_payments_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE UNIQUE INDEX "idx_payments_order_id_unique" ON "payments" ("orderId")`);
    await queryRunner.query(`CREATE INDEX "idx_payments_consumer_id" ON "payments" ("consumerId")`);
    await queryRunner.query(
      `CREATE INDEX "idx_payments_status_created_at" ON "payments" ("status", "createdAt")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_payments_provider_reference" ON "payments" ("providerReference")`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" ADD CONSTRAINT "FK_payments_order_id" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "payments" ADD CONSTRAINT "FK_payments_consumer_id" FOREIGN KEY ("consumerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT "FK_payments_consumer_id"`);
    await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT "FK_payments_order_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_payments_provider_reference"`);
    await queryRunner.query(`DROP INDEX "public"."idx_payments_status_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_payments_consumer_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_payments_order_id_unique"`);
    await queryRunner.query(`DROP TABLE "payments"`);
    await queryRunner.query(`DROP TYPE "public"."payments_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."payments_provider_enum"`);
  }
}
