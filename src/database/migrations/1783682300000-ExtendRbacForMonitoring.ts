import { MigrationInterface, QueryRunner } from 'typeorm';

export class ExtendRbacForMonitoring1783682300000 implements MigrationInterface {
  name = 'ExtendRbacForMonitoring1783682300000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "rbac_permissions" ("key", "name", "description", "isSystem")
      VALUES
        ('monitoring:read', 'Read Monitoring', 'Inspect system health, incidents, and alert rules', true),
        ('monitoring:manage', 'Manage Monitoring', 'Create incidents and alert thresholds', true)
      ON CONFLICT ("key") DO NOTHING
    `);

    await queryRunner.query(`
      INSERT INTO "rbac_role_permissions" ("roleId", "permissionId")
      SELECT role."id", permission."id"
      FROM "rbac_roles" role
      CROSS JOIN "rbac_permissions" permission
      WHERE role."key" IN ('superadmin', 'admin')
        AND permission."key" IN ('monitoring:read', 'monitoring:manage')
      ON CONFLICT DO NOTHING
    `);
  }

  public async down(): Promise<void> {
    // Preserve system permission history.
  }
}
