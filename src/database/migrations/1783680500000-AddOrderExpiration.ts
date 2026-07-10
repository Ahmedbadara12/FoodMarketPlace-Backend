import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOrderExpiration1783680500000 implements MigrationInterface {
  name = 'AddOrderExpiration1783680500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "orders" ADD "expiresAt" TIMESTAMP WITH TIME ZONE`);
    await queryRunner.query(
      `CREATE INDEX "idx_orders_status_expires_at" ON "orders" ("status", "expiresAt")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_orders_status_expires_at"`);
    await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "expiresAt"`);
  }
}
