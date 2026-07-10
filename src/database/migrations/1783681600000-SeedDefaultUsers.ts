import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedDefaultUsers1783681600000 implements MigrationInterface {
  name = 'SeedDefaultUsers1783681600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "users" ("name", "email", "password", "role", "phoneNumber", "isActive")
      VALUES
        (
          'Super Admin Egypt',
          'superadmin@foodrescue.eg',
          '$2b$12$aZnBpAaYN8yojs0xMUptmer3/6PLZ1GBR6a.EXCffr68G88DjzHhy',
          'superadmin',
          '+201000000000',
          true
        ),
        (
          'Admin Egypt',
          'admin@foodrescue.eg',
          '$2b$12$EtMi5NQgXctIZvPPkihy0.XpDrVSExayNgk9vVF68gZAJU9Iv6PCe',
          'admin',
          '+201000000001',
          true
        ),
        (
          'Zamalek Bakery Owner',
          'merchant@foodrescue.eg',
          '$2b$12$S55S8Q9OtQBxTIc9KHgN0OuDQG/K4TI2ryzmKblkG5bGr8UwA6lsW',
          'merchant',
          '+201000000002',
          true
        ),
        (
          'Cairo Consumer',
          'consumer@foodrescue.eg',
          '$2b$12$hFDPYoG3OoMDGNNtYmGy2uSqAeRREefXz4JN9tvUVtb/BaqfJmoTG',
          'consumer',
          '+201000000003',
          true
        )
      ON CONFLICT ("email") DO NOTHING
    `);

    await queryRunner.query(`
      INSERT INTO "rbac_user_roles" ("userId", "roleId")
      SELECT "users"."id", "rbac_roles"."id"
      FROM "users"
      JOIN "rbac_roles" ON "rbac_roles"."key" = "users"."role"::text
      WHERE "users"."email" IN (
        'superadmin@foodrescue.eg',
        'admin@foodrescue.eg',
        'merchant@foodrescue.eg',
        'consumer@foodrescue.eg'
      )
      ON CONFLICT ("userId", "roleId") DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM "rbac_user_roles"
      WHERE "userId" IN (
        SELECT "id"
        FROM "users"
        WHERE "email" IN (
          'superadmin@foodrescue.eg',
          'admin@foodrescue.eg',
          'merchant@foodrescue.eg',
          'consumer@foodrescue.eg'
        )
      )
    `);
    await queryRunner.query(`
      DELETE FROM "users"
      WHERE "email" IN (
        'superadmin@foodrescue.eg',
        'admin@foodrescue.eg',
        'merchant@foodrescue.eg',
        'consumer@foodrescue.eg'
      )
    `);
  }
}
