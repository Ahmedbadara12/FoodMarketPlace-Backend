import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCoreMarketplaceSchema1783680000000 implements MigrationInterface {
  name = 'CreateCoreMarketplaceSchema1783680000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(
      `CREATE TYPE "public"."users_role_enum" AS ENUM('consumer', 'merchant', 'admin')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."surprise_bags_category_enum" AS ENUM('bakery', 'meals', 'vegetarian', 'desserts')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."surprise_bags_status_enum" AS ENUM('active', 'sold_out', 'expired')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."orders_status_enum" AS ENUM('pending', 'paid', 'claimed', 'cancelled')`,
    );

    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(120) NOT NULL, "email" character varying(255) NOT NULL, "password" character varying(255) NOT NULL, "role" "public"."users_role_enum" NOT NULL DEFAULT 'consumer', "phoneNumber" character varying(32), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_users_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "merchant_stores" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "storeName" character varying(160) NOT NULL, "logoUrl" character varying(500), "latitude" double precision NOT NULL, "longitude" double precision NOT NULL, "address" text NOT NULL, "isVerified" boolean NOT NULL DEFAULT false, "pickupStart" time NOT NULL, "pickupEnd" time NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_merchant_stores_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "surprise_bags" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "storeId" uuid NOT NULL, "title" character varying(160) NOT NULL, "description" text, "category" "public"."surprise_bags_category_enum" NOT NULL, "originalPrice" numeric(10,2) NOT NULL, "discountedPrice" numeric(10,2) NOT NULL, "availableQuantity" integer NOT NULL DEFAULT 0, "status" "public"."surprise_bags_status_enum" NOT NULL DEFAULT 'active', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "expirationTime" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "PK_surprise_bags_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "orders" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "consumerId" uuid NOT NULL, "bagId" uuid NOT NULL, "storeId" uuid NOT NULL, "quantity" integer NOT NULL, "totalAmount" numeric(10,2) NOT NULL, "status" "public"."orders_status_enum" NOT NULL DEFAULT 'pending', "qrCodeSecret" character varying(128) NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_orders_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "reviews" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orderId" uuid NOT NULL, "consumerId" uuid NOT NULL, "rating" integer NOT NULL, "comment" text, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "chk_reviews_rating_range" CHECK ("rating" >= 1 AND "rating" <= 5), CONSTRAINT "PK_reviews_id" PRIMARY KEY ("id"))`,
    );

    await queryRunner.query(`CREATE UNIQUE INDEX "idx_users_email_unique" ON "users" ("email")`);
    await queryRunner.query(
      `CREATE INDEX "idx_merchant_stores_user_id" ON "merchant_stores" ("userId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_merchant_stores_latitude_longitude" ON "merchant_stores" ("latitude", "longitude")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_merchant_stores_verified" ON "merchant_stores" ("isVerified")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_surprise_bags_store_id" ON "surprise_bags" ("storeId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_surprise_bags_status_expiration" ON "surprise_bags" ("status", "expirationTime")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_surprise_bags_category" ON "surprise_bags" ("category")`,
    );
    await queryRunner.query(`CREATE INDEX "idx_orders_consumer_id" ON "orders" ("consumerId")`);
    await queryRunner.query(`CREATE INDEX "idx_orders_bag_id" ON "orders" ("bagId")`);
    await queryRunner.query(`CREATE INDEX "idx_orders_store_id" ON "orders" ("storeId")`);
    await queryRunner.query(
      `CREATE INDEX "idx_orders_status_created_at" ON "orders" ("status", "createdAt")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "idx_orders_qr_code_secret_unique" ON "orders" ("qrCodeSecret")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "idx_reviews_order_id_unique" ON "reviews" ("orderId")`,
    );
    await queryRunner.query(`CREATE INDEX "idx_reviews_consumer_id" ON "reviews" ("consumerId")`);

    await queryRunner.query(
      `ALTER TABLE "merchant_stores" ADD CONSTRAINT "FK_merchant_stores_user_id" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "surprise_bags" ADD CONSTRAINT "FK_surprise_bags_store_id" FOREIGN KEY ("storeId") REFERENCES "merchant_stores"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "FK_orders_consumer_id" FOREIGN KEY ("consumerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "FK_orders_bag_id" FOREIGN KEY ("bagId") REFERENCES "surprise_bags"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD CONSTRAINT "FK_orders_store_id" FOREIGN KEY ("storeId") REFERENCES "merchant_stores"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reviews" ADD CONSTRAINT "FK_reviews_order_id" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reviews" ADD CONSTRAINT "FK_reviews_consumer_id" FOREIGN KEY ("consumerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "reviews" DROP CONSTRAINT "FK_reviews_consumer_id"`);
    await queryRunner.query(`ALTER TABLE "reviews" DROP CONSTRAINT "FK_reviews_order_id"`);
    await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_orders_store_id"`);
    await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_orders_bag_id"`);
    await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_orders_consumer_id"`);
    await queryRunner.query(`ALTER TABLE "surprise_bags" DROP CONSTRAINT "FK_surprise_bags_store_id"`);
    await queryRunner.query(`ALTER TABLE "merchant_stores" DROP CONSTRAINT "FK_merchant_stores_user_id"`);

    await queryRunner.query(`DROP INDEX "public"."idx_reviews_consumer_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_reviews_order_id_unique"`);
    await queryRunner.query(`DROP INDEX "public"."idx_orders_qr_code_secret_unique"`);
    await queryRunner.query(`DROP INDEX "public"."idx_orders_status_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_orders_store_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_orders_bag_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_orders_consumer_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_surprise_bags_category"`);
    await queryRunner.query(`DROP INDEX "public"."idx_surprise_bags_status_expiration"`);
    await queryRunner.query(`DROP INDEX "public"."idx_surprise_bags_store_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_merchant_stores_verified"`);
    await queryRunner.query(`DROP INDEX "public"."idx_merchant_stores_latitude_longitude"`);
    await queryRunner.query(`DROP INDEX "public"."idx_merchant_stores_user_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_users_email_unique"`);

    await queryRunner.query(`DROP TABLE "reviews"`);
    await queryRunner.query(`DROP TABLE "orders"`);
    await queryRunner.query(`DROP TABLE "surprise_bags"`);
    await queryRunner.query(`DROP TABLE "merchant_stores"`);
    await queryRunner.query(`DROP TABLE "users"`);

    await queryRunner.query(`DROP TYPE "public"."orders_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."surprise_bags_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."surprise_bags_category_enum"`);
    await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
  }
}
