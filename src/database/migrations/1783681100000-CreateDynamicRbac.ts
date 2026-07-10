import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDynamicRbac1783681100000 implements MigrationInterface {
  name = 'CreateDynamicRbac1783681100000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "rbac_roles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "key" character varying(80) NOT NULL, "name" character varying(120) NOT NULL, "description" text, "isSystem" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_rbac_roles_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE UNIQUE INDEX "idx_rbac_roles_key_unique" ON "rbac_roles" ("key")`);
    await queryRunner.query(
      `CREATE TABLE "rbac_permissions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "key" character varying(120) NOT NULL, "name" character varying(160) NOT NULL, "description" text, "isSystem" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_rbac_permissions_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "idx_rbac_permissions_key_unique" ON "rbac_permissions" ("key")`,
    );
    await queryRunner.query(
      `CREATE TABLE "rbac_role_permissions" ("roleId" uuid NOT NULL, "permissionId" uuid NOT NULL, CONSTRAINT "PK_rbac_role_permissions" PRIMARY KEY ("roleId", "permissionId"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "rbac_user_roles" ("userId" uuid NOT NULL, "roleId" uuid NOT NULL, CONSTRAINT "PK_rbac_user_roles" PRIMARY KEY ("userId", "roleId"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "rbac_role_permissions" ADD CONSTRAINT "FK_rbac_role_permissions_role_id" FOREIGN KEY ("roleId") REFERENCES "rbac_roles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "rbac_role_permissions" ADD CONSTRAINT "FK_rbac_role_permissions_permission_id" FOREIGN KEY ("permissionId") REFERENCES "rbac_permissions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "rbac_user_roles" ADD CONSTRAINT "FK_rbac_user_roles_user_id" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "rbac_user_roles" ADD CONSTRAINT "FK_rbac_user_roles_role_id" FOREIGN KEY ("roleId") REFERENCES "rbac_roles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(`
      INSERT INTO "rbac_roles" ("key", "name", "description", "isSystem")
      VALUES
        ('superadmin', 'Super Admin', 'Full platform owner access', true),
        ('admin', 'Admin', 'Operational admin access', true),
        ('merchant', 'Merchant', 'Merchant store operator access', true),
        ('consumer', 'Consumer', 'Consumer mobile app access', true)
    `);
    await queryRunner.query(`
      INSERT INTO "rbac_permissions" ("key", "name", "description", "isSystem")
      VALUES
        ('users:read', 'Read Users', 'List and inspect users', true),
        ('users:manage', 'Manage Users', 'Create, update, and delete users', true),
        ('roles:manage', 'Manage Roles', 'Create and manage dynamic roles', true),
        ('permissions:manage', 'Manage Permissions', 'Create and manage permissions', true),
        ('stores:manage', 'Manage Stores', 'Manage merchant stores', true),
        ('orders:manage', 'Manage Orders', 'Manage orders and claims', true),
        ('payments:manage', 'Manage Payments', 'Manage payment operations', true),
        ('reviews:create', 'Create Reviews', 'Create consumer reviews', true),
        ('audit:read', 'Read Audit Logs', 'Read audit log entries', true)
    `);
    await queryRunner.query(`
      INSERT INTO "rbac_role_permissions" ("roleId", "permissionId")
      SELECT role."id", permission."id"
      FROM "rbac_roles" role
      CROSS JOIN "rbac_permissions" permission
      WHERE role."key" IN ('superadmin', 'admin')
    `);
    await queryRunner.query(`
      INSERT INTO "rbac_role_permissions" ("roleId", "permissionId")
      SELECT role."id", permission."id"
      FROM "rbac_roles" role
      JOIN "rbac_permissions" permission ON permission."key" IN ('stores:manage', 'orders:manage')
      WHERE role."key" = 'merchant'
    `);
    await queryRunner.query(`
      INSERT INTO "rbac_role_permissions" ("roleId", "permissionId")
      SELECT role."id", permission."id"
      FROM "rbac_roles" role
      JOIN "rbac_permissions" permission ON permission."key" = 'reviews:create'
      WHERE role."key" = 'consumer'
    `);
    await queryRunner.query(`
      INSERT INTO "rbac_user_roles" ("userId", "roleId")
      SELECT "users"."id", "rbac_roles"."id"
      FROM "users"
      JOIN "rbac_roles" ON "rbac_roles"."key" = "users"."role"::text
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "rbac_user_roles" DROP CONSTRAINT "FK_rbac_user_roles_role_id"`);
    await queryRunner.query(`ALTER TABLE "rbac_user_roles" DROP CONSTRAINT "FK_rbac_user_roles_user_id"`);
    await queryRunner.query(`ALTER TABLE "rbac_role_permissions" DROP CONSTRAINT "FK_rbac_role_permissions_permission_id"`);
    await queryRunner.query(`ALTER TABLE "rbac_role_permissions" DROP CONSTRAINT "FK_rbac_role_permissions_role_id"`);
    await queryRunner.query(`DROP TABLE "rbac_user_roles"`);
    await queryRunner.query(`DROP TABLE "rbac_role_permissions"`);
    await queryRunner.query(`DROP INDEX "public"."idx_rbac_permissions_key_unique"`);
    await queryRunner.query(`DROP TABLE "rbac_permissions"`);
    await queryRunner.query(`DROP INDEX "public"."idx_rbac_roles_key_unique"`);
    await queryRunner.query(`DROP TABLE "rbac_roles"`);
  }
}
