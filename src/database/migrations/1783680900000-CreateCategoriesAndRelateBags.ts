import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCategoriesAndRelateBags1783680900000 implements MigrationInterface {
  name = 'CreateCategoriesAndRelateBags1783680900000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "categories" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(120) NOT NULL, "storeId" uuid NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_categories_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "idx_categories_store_id" ON "categories" ("storeId")`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "idx_categories_store_name_unique" ON "categories" ("storeId", "name")`,
    );
    await queryRunner.query(
      `ALTER TABLE "categories" ADD CONSTRAINT "FK_categories_store_id" FOREIGN KEY ("storeId") REFERENCES "merchant_stores"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(`ALTER TABLE "surprise_bags" ADD "categoryId" uuid`);
    await queryRunner.query(`
      INSERT INTO "categories" ("storeId", "name")
      SELECT DISTINCT
        "storeId",
        CASE "category"::text
          WHEN 'bakery' THEN 'Bakery & Pastries'
          WHEN 'meals' THEN 'Ready Meals'
          WHEN 'vegetarian' THEN 'Fresh Produce & Salads'
          WHEN 'desserts' THEN 'Desserts & Drinks'
          ELSE 'General'
        END
      FROM "surprise_bags"
      ON CONFLICT ("storeId", "name") DO NOTHING
    `);
    await queryRunner.query(`
      UPDATE "surprise_bags" "bag"
      SET "categoryId" = "category"."id"
      FROM "categories" "category"
      WHERE "category"."storeId" = "bag"."storeId"
        AND "category"."name" =
          CASE "bag"."category"::text
            WHEN 'bakery' THEN 'Bakery & Pastries'
            WHEN 'meals' THEN 'Ready Meals'
            WHEN 'vegetarian' THEN 'Fresh Produce & Salads'
            WHEN 'desserts' THEN 'Desserts & Drinks'
            ELSE 'General'
          END
    `);
    await queryRunner.query(`ALTER TABLE "surprise_bags" ALTER COLUMN "categoryId" SET NOT NULL`);
    await queryRunner.query(
      `CREATE INDEX "idx_surprise_bags_category_id" ON "surprise_bags" ("categoryId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "surprise_bags" ADD CONSTRAINT "FK_surprise_bags_category_id" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "public"."idx_surprise_bags_category"`);
    await queryRunner.query(`ALTER TABLE "surprise_bags" DROP COLUMN "category"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."surprise_bags_category_enum"`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."surprise_bags_category_enum" AS ENUM('bakery', 'meals', 'vegetarian', 'desserts')`,
    );
    await queryRunner.query(`ALTER TABLE "surprise_bags" ADD "category" "public"."surprise_bags_category_enum"`);
    await queryRunner.query(`
      UPDATE "surprise_bags" "bag"
      SET "category" =
        CASE "category"."name"
          WHEN 'Bakery & Pastries' THEN 'bakery'::"public"."surprise_bags_category_enum"
          WHEN 'Ready Meals' THEN 'meals'::"public"."surprise_bags_category_enum"
          WHEN 'Fresh Produce & Salads' THEN 'vegetarian'::"public"."surprise_bags_category_enum"
          WHEN 'Desserts & Drinks' THEN 'desserts'::"public"."surprise_bags_category_enum"
          ELSE 'meals'::"public"."surprise_bags_category_enum"
        END
      FROM "categories" "category"
      WHERE "category"."id" = "bag"."categoryId"
    `);
    await queryRunner.query(`ALTER TABLE "surprise_bags" ALTER COLUMN "category" SET NOT NULL`);
    await queryRunner.query(`CREATE INDEX "idx_surprise_bags_category" ON "surprise_bags" ("category")`);
    await queryRunner.query(`ALTER TABLE "surprise_bags" DROP CONSTRAINT "FK_surprise_bags_category_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_surprise_bags_category_id"`);
    await queryRunner.query(`ALTER TABLE "surprise_bags" DROP COLUMN "categoryId"`);
    await queryRunner.query(`ALTER TABLE "categories" DROP CONSTRAINT "FK_categories_store_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_categories_store_name_unique"`);
    await queryRunner.query(`DROP INDEX "public"."idx_categories_store_id"`);
    await queryRunner.query(`DROP TABLE "categories"`);
  }
}
