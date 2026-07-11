import { MigrationInterface, QueryRunner } from 'typeorm';

export class ExtendRbacForJobs1783682100000 implements MigrationInterface {
  name = 'ExtendRbacForJobs1783682100000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "rbac_permissions" ("key", "name", "description", "isSystem")
      VALUES
        ('jobs:read', 'Read Jobs', 'Inspect queued and processed background jobs', true),
        ('jobs:manage', 'Manage Jobs', 'Enqueue and retry background jobs', true)
      ON CONFLICT ("key") DO NOTHING
    `);

    await queryRunner.query(`
      INSERT INTO "rbac_role_permissions" ("roleId", "permissionId")
      SELECT role."id", permission."id"
      FROM "rbac_roles" role
      CROSS JOIN "rbac_permissions" permission
      WHERE role."key" IN ('superadmin', 'admin')
        AND permission."key" IN ('jobs:read', 'jobs:manage')
      ON CONFLICT DO NOTHING
    `);
  }

  public async down(): Promise<void> {
    // Preserve system permission history.
  }
}
