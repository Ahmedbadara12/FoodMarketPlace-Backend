import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOrderTrackingEvents1783682400000 implements MigrationInterface {
  name = 'CreateOrderTrackingEvents1783682400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "order_tracking_events" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "orderId" uuid NOT NULL,
        "status" character varying CHECK ("status" IN ('reserved', 'payment_confirmed', 'preparing', 'ready_for_pickup', 'customer_arriving', 'picked_up', 'cancelled', 'delayed')) NOT NULL,
        "actorUserId" uuid,
        "message" character varying(255),
        "estimatedReadyAt" TIMESTAMP WITH TIME ZONE,
        "metadata" jsonb,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_order_tracking_events_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "idx_order_tracking_events_order_created_at" ON "order_tracking_events" ("orderId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_order_tracking_events_status_created_at" ON "order_tracking_events" ("status", "createdAt")`);
    await queryRunner.query(`ALTER TABLE "order_tracking_events" ADD CONSTRAINT "FK_order_tracking_events_order_id" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "order_tracking_events" ADD CONSTRAINT "FK_order_tracking_events_actor_user_id" FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "order_tracking_events" DROP CONSTRAINT "FK_order_tracking_events_actor_user_id"`);
    await queryRunner.query(`ALTER TABLE "order_tracking_events" DROP CONSTRAINT "FK_order_tracking_events_order_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_order_tracking_events_status_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_order_tracking_events_order_created_at"`);
    await queryRunner.query(`DROP TABLE "order_tracking_events"`);
  }
}
