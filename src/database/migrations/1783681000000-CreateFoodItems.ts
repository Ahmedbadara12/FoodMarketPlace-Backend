import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateFoodItems1783681000000 implements MigrationInterface {
  name = 'CreateFoodItems1783681000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "food_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "storeId" uuid NOT NULL, "categoryId" uuid NOT NULL, "name" character varying(160) NOT NULL, "description" text, "imageUrl" character varying(500), "basePrice" numeric(10,2) NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_food_items_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "idx_food_items_store_id" ON "food_items" ("storeId")`);
    await queryRunner.query(`CREATE INDEX "idx_food_items_category_id" ON "food_items" ("categoryId")`);
    await queryRunner.query(
      `CREATE INDEX "idx_food_items_store_active" ON "food_items" ("storeId", "isActive")`,
    );
    await queryRunner.query(
      `ALTER TABLE "food_items" ADD CONSTRAINT "FK_food_items_store_id" FOREIGN KEY ("storeId") REFERENCES "merchant_stores"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "food_items" ADD CONSTRAINT "FK_food_items_category_id" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "surprise_bags" ADD "itemId" uuid`);
    await queryRunner.query(`CREATE INDEX "idx_surprise_bags_item_id" ON "surprise_bags" ("itemId")`);
    await queryRunner.query(
      `ALTER TABLE "surprise_bags" ADD CONSTRAINT "FK_surprise_bags_item_id" FOREIGN KEY ("itemId") REFERENCES "food_items"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "surprise_bags" DROP CONSTRAINT "FK_surprise_bags_item_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_surprise_bags_item_id"`);
    await queryRunner.query(`ALTER TABLE "surprise_bags" DROP COLUMN "itemId"`);
    await queryRunner.query(`ALTER TABLE "food_items" DROP CONSTRAINT "FK_food_items_category_id"`);
    await queryRunner.query(`ALTER TABLE "food_items" DROP CONSTRAINT "FK_food_items_store_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_food_items_store_active"`);
    await queryRunner.query(`DROP INDEX "public"."idx_food_items_category_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_food_items_store_id"`);
    await queryRunner.query(`DROP TABLE "food_items"`);
  }
}
