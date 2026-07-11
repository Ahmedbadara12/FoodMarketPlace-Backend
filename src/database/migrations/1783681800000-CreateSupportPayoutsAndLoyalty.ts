import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSupportPayoutsAndLoyalty1783681800000 implements MigrationInterface {
  name = 'CreateSupportPayoutsAndLoyalty1783681800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'support.ticket_created'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'support.ticket_updated'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'support.message_created'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'payout.created'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'payout.ledger_entry_created'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'loyalty.event_created'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'loyalty.referral_created'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_resourcetype_enum" ADD VALUE IF NOT EXISTS 'support_ticket'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_resourcetype_enum" ADD VALUE IF NOT EXISTS 'payout'`);
    await queryRunner.query(`ALTER TYPE "public"."audit_logs_resourcetype_enum" ADD VALUE IF NOT EXISTS 'loyalty'`);

    await queryRunner.query(`
      INSERT INTO "rbac_permissions" ("key", "name", "description", "isSystem")
      VALUES
        ('support:read', 'Read Support Tickets', 'List and inspect support tickets', true),
        ('support:manage', 'Manage Support Tickets', 'Assign and update support tickets', true),
        ('payouts:read', 'Read Merchant Payouts', 'Inspect merchant payout and ledger data', true),
        ('payouts:manage', 'Manage Merchant Payouts', 'Create payouts and ledger adjustments', true),
        ('loyalty:read', 'Read Loyalty Data', 'Inspect loyalty and referral metrics', true),
        ('loyalty:manage', 'Manage Loyalty Data', 'Create loyalty adjustments and program events', true)
      ON CONFLICT ("key") DO NOTHING
    `);

    await queryRunner.query(`
      INSERT INTO "rbac_role_permissions" ("roleId", "permissionId")
      SELECT role."id", permission."id"
      FROM "rbac_roles" role
      CROSS JOIN "rbac_permissions" permission
      WHERE role."key" IN ('superadmin', 'admin')
        AND permission."key" IN (
          'support:read',
          'support:manage',
          'payouts:read',
          'payouts:manage',
          'loyalty:read',
          'loyalty:manage'
        )
      ON CONFLICT DO NOTHING
    `);

    await queryRunner.query(`
      CREATE TABLE "support_tickets" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "requesterUserId" uuid NOT NULL,
        "assignedAdminUserId" uuid,
        "storeId" uuid,
        "orderId" uuid,
        "subject" character varying(160) NOT NULL,
        "issueType" character varying(120) NOT NULL,
        "status" character varying CHECK ("status" IN ('open', 'pending', 'resolved', 'closed')) NOT NULL DEFAULT 'open',
        "priority" character varying CHECK ("priority" IN ('low', 'medium', 'high', 'urgent')) NOT NULL DEFAULT 'medium',
        "channel" character varying CHECK ("channel" IN ('consumer', 'merchant')) NOT NULL,
        "description" text NOT NULL,
        "metadata" jsonb,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_support_tickets_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "idx_support_tickets_requester_created_at" ON "support_tickets" ("requesterUserId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_support_tickets_store_created_at" ON "support_tickets" ("storeId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_support_tickets_status_priority" ON "support_tickets" ("status", "priority")`);
    await queryRunner.query(`
      CREATE TABLE "support_messages" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "ticketId" uuid NOT NULL,
        "authorUserId" uuid NOT NULL,
        "body" text NOT NULL,
        "isInternal" boolean NOT NULL DEFAULT false,
        "attachments" jsonb,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_support_messages_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "idx_support_messages_ticket_created_at" ON "support_messages" ("ticketId", "createdAt")`);
    await queryRunner.query(`ALTER TABLE "support_tickets" ADD CONSTRAINT "FK_support_tickets_requester_user_id" FOREIGN KEY ("requesterUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "support_tickets" ADD CONSTRAINT "FK_support_tickets_assigned_admin_user_id" FOREIGN KEY ("assignedAdminUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "support_tickets" ADD CONSTRAINT "FK_support_tickets_store_id" FOREIGN KEY ("storeId") REFERENCES "merchant_stores"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "support_tickets" ADD CONSTRAINT "FK_support_tickets_order_id" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "support_messages" ADD CONSTRAINT "FK_support_messages_ticket_id" FOREIGN KEY ("ticketId") REFERENCES "support_tickets"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "support_messages" ADD CONSTRAINT "FK_support_messages_author_user_id" FOREIGN KEY ("authorUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);

    await queryRunner.query(`
      CREATE TABLE "merchant_payouts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "storeId" uuid NOT NULL,
        "approvedByUserId" uuid,
        "amount" numeric(12,2) NOT NULL,
        "currency" char(3) NOT NULL DEFAULT 'EGP',
        "status" character varying CHECK ("status" IN ('pending', 'approved', 'paid', 'held', 'failed')) NOT NULL DEFAULT 'pending',
        "payoutFrequency" character varying(32) NOT NULL DEFAULT 'weekly',
        "destinationType" character varying(32) NOT NULL DEFAULT 'bank_account',
        "destinationMasked" character varying(255),
        "note" text,
        "paidAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_merchant_payouts_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "idx_merchant_payouts_store_created_at" ON "merchant_payouts" ("storeId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_merchant_payouts_status_created_at" ON "merchant_payouts" ("status", "createdAt")`);
    await queryRunner.query(`
      CREATE TABLE "merchant_ledger_entries" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "storeId" uuid NOT NULL,
        "orderId" uuid,
        "payoutId" uuid,
        "type" character varying CHECK ("type" IN ('order', 'refund', 'adjustment', 'penalty', 'bonus', 'payout')) NOT NULL,
        "amount" numeric(12,2) NOT NULL,
        "currency" char(3) NOT NULL DEFAULT 'EGP',
        "description" character varying(255) NOT NULL,
        "metadata" jsonb,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_merchant_ledger_entries_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "idx_merchant_ledger_entries_store_created_at" ON "merchant_ledger_entries" ("storeId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_merchant_ledger_entries_type_created_at" ON "merchant_ledger_entries" ("type", "createdAt")`);
    await queryRunner.query(`ALTER TABLE "merchant_payouts" ADD CONSTRAINT "FK_merchant_payouts_store_id" FOREIGN KEY ("storeId") REFERENCES "merchant_stores"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "merchant_payouts" ADD CONSTRAINT "FK_merchant_payouts_approved_by_user_id" FOREIGN KEY ("approvedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "merchant_ledger_entries" ADD CONSTRAINT "FK_merchant_ledger_entries_store_id" FOREIGN KEY ("storeId") REFERENCES "merchant_stores"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "merchant_ledger_entries" ADD CONSTRAINT "FK_merchant_ledger_entries_order_id" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "merchant_ledger_entries" ADD CONSTRAINT "FK_merchant_ledger_entries_payout_id" FOREIGN KEY ("payoutId") REFERENCES "merchant_payouts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);

    await queryRunner.query(`
      CREATE TABLE "loyalty_accounts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "pointsBalance" integer NOT NULL DEFAULT 0,
        "tier" character varying CHECK ("tier" IN ('starter', 'saver', 'hero')) NOT NULL DEFAULT 'starter',
        "referralCode" character varying(32),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_loyalty_accounts_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "idx_loyalty_accounts_user_id_unique" ON "loyalty_accounts" ("userId")`);
    await queryRunner.query(`
      CREATE TABLE "loyalty_events" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "accountId" uuid NOT NULL,
        "orderId" uuid,
        "actorUserId" uuid,
        "type" character varying CHECK ("type" IN ('earned', 'redeemed', 'adjusted', 'expired', 'referral')) NOT NULL,
        "points" integer NOT NULL,
        "description" character varying(255) NOT NULL,
        "metadata" jsonb,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_loyalty_events_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "idx_loyalty_events_account_created_at" ON "loyalty_events" ("accountId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_loyalty_events_type_created_at" ON "loyalty_events" ("type", "createdAt")`);
    await queryRunner.query(`
      CREATE TABLE "referrals" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "referrerUserId" uuid NOT NULL,
        "referredUserId" uuid,
        "status" character varying CHECK ("status" IN ('pending', 'completed', 'reversed')) NOT NULL DEFAULT 'pending',
        "rewardPoints" integer NOT NULL DEFAULT 0,
        "referralCode" character varying(32) NOT NULL,
        "metadata" jsonb,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_referrals_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "idx_referrals_referrer_created_at" ON "referrals" ("referrerUserId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "idx_referrals_status_created_at" ON "referrals" ("status", "createdAt")`);
    await queryRunner.query(`ALTER TABLE "loyalty_accounts" ADD CONSTRAINT "FK_loyalty_accounts_user_id" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "loyalty_events" ADD CONSTRAINT "FK_loyalty_events_account_id" FOREIGN KEY ("accountId") REFERENCES "loyalty_accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "loyalty_events" ADD CONSTRAINT "FK_loyalty_events_order_id" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "loyalty_events" ADD CONSTRAINT "FK_loyalty_events_actor_user_id" FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "referrals" ADD CONSTRAINT "FK_referrals_referrer_user_id" FOREIGN KEY ("referrerUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "referrals" ADD CONSTRAINT "FK_referrals_referred_user_id" FOREIGN KEY ("referredUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "referrals" DROP CONSTRAINT "FK_referrals_referred_user_id"`);
    await queryRunner.query(`ALTER TABLE "referrals" DROP CONSTRAINT "FK_referrals_referrer_user_id"`);
    await queryRunner.query(`ALTER TABLE "loyalty_events" DROP CONSTRAINT "FK_loyalty_events_actor_user_id"`);
    await queryRunner.query(`ALTER TABLE "loyalty_events" DROP CONSTRAINT "FK_loyalty_events_order_id"`);
    await queryRunner.query(`ALTER TABLE "loyalty_events" DROP CONSTRAINT "FK_loyalty_events_account_id"`);
    await queryRunner.query(`ALTER TABLE "loyalty_accounts" DROP CONSTRAINT "FK_loyalty_accounts_user_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_referrals_status_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_referrals_referrer_created_at"`);
    await queryRunner.query(`DROP TABLE "referrals"`);
    await queryRunner.query(`DROP INDEX "public"."idx_loyalty_events_type_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_loyalty_events_account_created_at"`);
    await queryRunner.query(`DROP TABLE "loyalty_events"`);
    await queryRunner.query(`DROP INDEX "public"."idx_loyalty_accounts_user_id_unique"`);
    await queryRunner.query(`DROP TABLE "loyalty_accounts"`);
    await queryRunner.query(`ALTER TABLE "merchant_ledger_entries" DROP CONSTRAINT "FK_merchant_ledger_entries_payout_id"`);
    await queryRunner.query(`ALTER TABLE "merchant_ledger_entries" DROP CONSTRAINT "FK_merchant_ledger_entries_order_id"`);
    await queryRunner.query(`ALTER TABLE "merchant_ledger_entries" DROP CONSTRAINT "FK_merchant_ledger_entries_store_id"`);
    await queryRunner.query(`ALTER TABLE "merchant_payouts" DROP CONSTRAINT "FK_merchant_payouts_approved_by_user_id"`);
    await queryRunner.query(`ALTER TABLE "merchant_payouts" DROP CONSTRAINT "FK_merchant_payouts_store_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_merchant_ledger_entries_type_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_merchant_ledger_entries_store_created_at"`);
    await queryRunner.query(`DROP TABLE "merchant_ledger_entries"`);
    await queryRunner.query(`DROP INDEX "public"."idx_merchant_payouts_status_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_merchant_payouts_store_created_at"`);
    await queryRunner.query(`DROP TABLE "merchant_payouts"`);
    await queryRunner.query(`ALTER TABLE "support_messages" DROP CONSTRAINT "FK_support_messages_author_user_id"`);
    await queryRunner.query(`ALTER TABLE "support_messages" DROP CONSTRAINT "FK_support_messages_ticket_id"`);
    await queryRunner.query(`ALTER TABLE "support_tickets" DROP CONSTRAINT "FK_support_tickets_order_id"`);
    await queryRunner.query(`ALTER TABLE "support_tickets" DROP CONSTRAINT "FK_support_tickets_store_id"`);
    await queryRunner.query(`ALTER TABLE "support_tickets" DROP CONSTRAINT "FK_support_tickets_assigned_admin_user_id"`);
    await queryRunner.query(`ALTER TABLE "support_tickets" DROP CONSTRAINT "FK_support_tickets_requester_user_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_support_messages_ticket_created_at"`);
    await queryRunner.query(`DROP TABLE "support_messages"`);
    await queryRunner.query(`DROP INDEX "public"."idx_support_tickets_status_priority"`);
    await queryRunner.query(`DROP INDEX "public"."idx_support_tickets_store_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."idx_support_tickets_requester_created_at"`);
    await queryRunner.query(`DROP TABLE "support_tickets"`);
  }
}
