import { existsSync, readFileSync } from 'fs';

describe('docker bootstrap configuration', () => {
  it('defines postgres and api services with database health checks', () => {
    expect(existsSync('docker-compose.yml')).toBe(true);

    const compose = readFileSync('docker-compose.yml', 'utf8');

    expect(compose).toContain('postgres:');
    expect(compose).toContain('api:');
    expect(compose).toContain('pg_isready');
    expect(compose).toContain('food_rescue_marketplace');
    expect(compose).toContain('npm run migration:run');
    expect(compose).toContain('npm run seed:egypt');
  });

  it('adds package scripts for local database bootstrap', () => {
    const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as {
      scripts: Record<string, string>;
    };

    expect(packageJson.scripts['db:up']).toBe('docker compose up -d postgres');
    expect(packageJson.scripts['db:bootstrap']).toContain('npm run migration:run');
    expect(packageJson.scripts['docker:up']).toBe('docker compose up --build');
  });

  it('keeps Docker build context small', () => {
    expect(existsSync('.dockerignore')).toBe(true);

    const dockerIgnore = readFileSync('.dockerignore', 'utf8');

    expect(dockerIgnore).toContain('node_modules');
    expect(dockerIgnore).toContain('dist');
    expect(dockerIgnore).toContain('.env');
  });
});
