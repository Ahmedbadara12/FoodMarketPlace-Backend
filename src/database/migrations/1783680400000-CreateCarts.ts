import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCarts1783680400000 implements MigrationInterface {
  name = 'CreateCarts1783680400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "public"."carts_status_enum" AS ENUM('active')`);
    await queryRunner.query(
      `CREATE TABLE "carts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "consumerId" uuid NOT NULL, "storeId" uuid, "status" "public"."carts_status_enum" NOT NULL DEFAULT 'active', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_carts_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "cart_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "cartId" uuid NOT NULL, "bagId" uuid NOT NULL, "quantity" integer NOT NULL, "unitPriceSnapshot" numeric(10,2) NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_cart_items_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "idx_carts_consumer_active_unique" ON "carts" ("consumerId") WHERE "status" = 'active'`,
    );
    await queryRunner.query(`CREATE INDEX "idx_carts_store_id" ON "carts" ("storeId")`);
    await queryRunner.query(`CREATE INDEX "idx_cart_items_cart_id" ON "cart_items" ("cartId")`);
    await queryRunner.query(`CREATE INDEX "idx_cart_items_bag_id" ON "cart_items" ("bagId")`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "idx_cart_items_cart_bag_unique" ON "cart_items" ("cartId", "bagId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "carts" ADD CONSTRAINT "FK_carts_consumer_id" FOREIGN KEY ("consumerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "carts" ADD CONSTRAINT "FK_carts_store_id" FOREIGN KEY ("storeId") REFERENCES "merchant_stores"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cart_items" ADD CONSTRAINT "FK_cart_items_cart_id" FOREIGN KEY ("cartId") REFERENCES "carts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cart_items" ADD CONSTRAINT "FK_cart_items_bag_id" FOREIGN KEY ("bagId") REFERENCES "surprise_bags"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "cart_items" DROP CONSTRAINT "FK_cart_items_bag_id"`);
    await queryRunner.query(`ALTER TABLE "cart_items" DROP CONSTRAINT "FK_cart_items_cart_id"`);
    await queryRunner.query(`ALTER TABLE "carts" DROP CONSTRAINT "FK_carts_store_id"`);
    await queryRunner.query(`ALTER TABLE "carts" DROP CONSTRAINT "FK_carts_consumer_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_cart_items_cart_bag_unique"`);
    await queryRunner.query(`DROP INDEX "public"."idx_cart_items_bag_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_cart_items_cart_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_carts_store_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_carts_consumer_active_unique"`);
    await queryRunner.query(`DROP TABLE "cart_items"`);
    await queryRunner.query(`DROP TABLE "carts"`);
    await queryRunner.query(`DROP TYPE "public"."carts_status_enum"`);
  }
}
