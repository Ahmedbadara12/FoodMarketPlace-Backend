import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateStoreStaff1783681400000 implements MigrationInterface {
  name = 'CreateStoreStaff1783681400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "public"."store_staff_role_enum" AS ENUM('manager', 'cashier', 'viewer')`);
    await queryRunner.query(
      `CREATE TABLE "store_staff" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "storeId" uuid NOT NULL, "userId" uuid NOT NULL, "role" "public"."store_staff_role_enum" NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_store_staff_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE UNIQUE INDEX "idx_store_staff_store_user_unique" ON "store_staff" ("storeId", "userId")`);
    await queryRunner.query(`CREATE INDEX "idx_store_staff_user_active" ON "store_staff" ("userId", "isActive")`);
    await queryRunner.query(
      `ALTER TABLE "store_staff" ADD CONSTRAINT "FK_store_staff_store_id" FOREIGN KEY ("storeId") REFERENCES "merchant_stores"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "store_staff" ADD CONSTRAINT "FK_store_staff_user_id" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "store_staff" DROP CONSTRAINT "FK_store_staff_user_id"`);
    await queryRunner.query(`ALTER TABLE "store_staff" DROP CONSTRAINT "FK_store_staff_store_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_store_staff_user_active"`);
    await queryRunner.query(`DROP INDEX "public"."idx_store_staff_store_user_unique"`);
    await queryRunner.query(`DROP TABLE "store_staff"`);
    await queryRunner.query(`DROP TYPE "public"."store_staff_role_enum"`);
  }
}
