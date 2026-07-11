import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCommunicationsModule1783681900000 implements MigrationInterface {
  name = 'CreateCommunicationsModule1783681900000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'notification.created'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'notification.template_created'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'notification.campaign_created'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'notification.suppression_created'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_resourcetype_enum" ADD VALUE IF NOT EXISTS 'notification'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_resourcetype_enum" ADD VALUE IF NOT EXISTS 'notification_template'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_resourcetype_enum" ADD VALUE IF NOT EXISTS 'notification_campaign'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_resourcetype_enum" ADD VALUE IF NOT EXISTS 'notification_suppression'`);

    await queryRunner.query(`
      INSERT INTO "rbac_permissions" ("key", "name", "description", "isSystem")
      VALUES
        ('communications:read', 'Read Communications', 'Inspect notifications, campaigns, and delivery states', true),
        ('communications:manage', 'Manage Communications', 'Create campaigns, templates, and suppressions', true)
      ON CONFLICT ("key") DO NOTHING
    `);

    await queryRunner.query(`
      INSERT INTO "rbac_role_permissions" ("roleId", "permissionId")
      SELECT role."id", permission."id"
      FROM "rbac_roles" role
      CROSS JOIN "rbac_permissions" permission
      WHERE role."key" IN ('superadmin', 'admin')
        AND permission."key" IN ('communications:read', 'communications:manage')
      ON CONFLICT DO NOTHING
    `);

    await queryRunner.query(`
      CREATE TABLE "notification_preferences" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "orderUpdatesPush" boolean NOT NULL DEFAULT true,
        "pickupRemindersPush" boolean NOT NULL DEFAULT true,
        "supportRepliesPush" boolean NOT NULL DEFAULT true,
        "rewardActivityPush" boolean NOT NULL DEFAULT true,
        "referralUpdatesPush" boolean NOT NULL DEFAULT true,
        "promotionsPush" boolean NOT NULL DEFAULT false,
        "orderUpdatesSms" boolean NOT NULL DEFAULT false,
        "supportRepliesSms" boolean NOT NULL DEFAULT false,
        "promotionsSms" boolean NOT NULL DEFAULT false,
        "orderUpdatesEmail" boolean NOT NULL DEFAULT true,
        "supportRepliesEmail" boolean NOT NULL DEFAULT true,
        "promotionsEmail" boolean NOT NULL DEFAULT false,
        "quietHoursStart" character varying(5),
        "quietHoursEnd" character varying(5),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notification_preferences_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "idx_notification_preferences_user_id_unique" ON "notification_preferences" ("userId")`);
    await queryRunner.query(`
      CREATE TABLE "notification_records" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "channel" character varying CHECK ("channel" IN ('push', 'sms', 'email', 'in_app')) NOT NULL,
        "category" character varying CHECK ("category" IN ('order', 'pickup', 'support', 'loyalty', 'referral', 'payout', 'promotion', 'security')) NOT NULL,
        "deliveryStatus" character varying CHECK ("deliveryStatus" IN ('queued', 'sent', 'delivered', 'failed', 'suppressed')) NOT NULL DEFAULT 'queued',
        "title" character varying(180) NOT NULL,
        "body" text NOT NULL,
        "deepLink" character varying(255),
        "isRead" boolean NOT NULL DEFAULT false,
        "readAt" TIMESTAMP WITH TIME ZONE,
        "templateKey" character varying(120),
        "campaignId" uuid,
        "metadata" jsonb,
        "failureReason" character varying(255),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notification_records_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "idx_notification_records_user_created_at" ON "notification_records" ("userId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_notification_records_status_created_at" ON "notification_records" ("deliveryStatus", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_notification_records_category_created_at" ON "notification_records" ("category", "createdAt")`);
    await queryRunner.query(`
      CREATE TABLE "notification_templates" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "key" character varying(120) NOT NULL,
        "name" character varying(160) NOT NULL,
        "category" character varying(32) NOT NULL,
        "channel" character varying(32) NOT NULL,
        "titleEn" character varying(180) NOT NULL,
        "titleAr" character varying(180) NOT NULL,
        "bodyEn" text NOT NULL,
        "bodyAr" text NOT NULL,
        "variables" jsonb,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notification_templates_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "idx_notification_templates_key_unique" ON "notification_templates" ("key")`);
    await queryRunner.query(`
      CREATE TABLE "notification_campaigns" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(180) NOT NULL,
        "channel" character varying(32) NOT NULL,
        "category" character varying(32) NOT NULL,
        "status" character varying CHECK ("status" IN ('draft', 'scheduled', 'sent', 'cancelled')) NOT NULL DEFAULT 'draft',
        "titleEn" character varying(180) NOT NULL,
        "titleAr" character varying(180) NOT NULL,
        "bodyEn" text NOT NULL,
        "bodyAr" text NOT NULL,
        "audienceRules" jsonb,
        "scheduledFor" TIMESTAMP WITH TIME ZONE,
        "sentAt" TIMESTAMP WITH TIME ZONE,
        "createdByUserId" uuid,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notification_campaigns_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "idx_notification_campaigns_status_created_at" ON "notification_campaigns" ("status", "createdAt")`);
    await queryRunner.query(`
      CREATE TABLE "notification_suppressions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "channel" character varying(32) NOT NULL,
        "reason" character varying(255) NOT NULL,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notification_suppressions_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "idx_notification_suppressions_user_created_at" ON "notification_suppressions" ("userId", "createdAt")`);
    await queryRunner.query(`ALTER TABLE "notification_preferences" ADD CONSTRAINT "FK_notification_preferences_user_id" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "notification_records" ADD CONSTRAINT "FK_notification_records_user_id" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "notification_campaigns" ADD CONSTRAINT "FK_notification_campaigns_created_by_user_id" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "notification_suppressions" ADD CONSTRAINT "FK_notification_suppressions_user_id" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "notification_suppressions" DROP CONSTRAINT "FK_notification_suppressions_user_id"`);
    await queryRunner.query(`ALTER TABLE "notification_campaigns" DROP CONSTRAINT "FK_notification_campaigns_created_by_user_id"`);
    await queryRunner.query(`ALTER TABLE "notification_records" DROP CONSTRAINT "FK_notification_records_user_id"`);
    await queryRunner.query(`ALTER TABLE "notification_preferences" DROP CONSTRAINT "FK_notification_preferences_user_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_notification_suppressions_user_created_at"`);
    await queryRunner.query(`DROP TABLE "notification_suppressions"`);
    await queryRunner.query(`DROP INDEX "public"."idx_notification_campaigns_status_created_at"`);
    await queryRunner.query(`DROP TABLE "notification_campaigns"`);
    await queryRunner.query(`DROP INDEX "public"."idx_notification_templates_key_unique"`);
    await queryRunner.query(`DROP TABLE "notification_templates"`);
    await queryRunner.query(`DROP INDEX "public"."idx_notification_records_category_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_notification_records_status_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_notification_records_user_created_at"`);
    await queryRunner.query(`DROP TABLE "notification_records"`);
    await queryRunner.query(`DROP INDEX "public"."idx_notification_preferences_user_id_unique"`);
    await queryRunner.query(`DROP TABLE "notification_preferences"`);
  }
}
