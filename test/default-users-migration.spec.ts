import { existsSync, readFileSync } from 'fs';

describe('default users migration', () => {
  const migrationPath = 'src/database/migrations/1783681600000-SeedDefaultUsers.ts';

  it('creates stable demo/admin users during migrations', () => {
    expect(existsSync(migrationPath)).toBe(true);

    const migration = readFileSync(migrationPath, 'utf8');

    expect(migration).toContain('superadmin@foodrescue.eg');
    expect(migration).toContain('admin@foodrescue.eg');
    expect(migration).toContain('merchant@foodrescue.eg');
    expect(migration).toContain('consumer@foodrescue.eg');
    expect(migration).toContain('ON CONFLICT ("email") DO NOTHING');
    expect(migration).toContain('"rbac_user_roles"');
    expect(migration).toContain('"rbac_roles"."key" = "users"."role"::text');
  });
});
