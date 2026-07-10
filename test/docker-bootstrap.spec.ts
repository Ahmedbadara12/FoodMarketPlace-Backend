import { existsSync, readFileSync } from 'fs';

describe('docker bootstrap configuration', () => {
  it('defines postgres, redis, and api services with health checks', () => {
    expect(existsSync('docker-compose.yml')).toBe(true);

    const compose = readFileSync('docker-compose.yml', 'utf8');

    expect(compose).toContain('postgres:');
    expect(compose).toContain('redis:');
    expect(compose).toContain('api:');
    expect(compose).toContain('pg_isready');
    expect(compose).toContain('redis-cli ping');
    expect(compose).toContain('food_rescue_marketplace');
    expect(compose).toContain('npm run migration:run');
    expect(compose).toContain('npm run seed:egypt');
    expect(compose).toContain('redis_data:');
    expect(compose).toContain('REDIS_URL: redis://redis:6379');
    expect(compose).toContain('wget --spider -q http://localhost:3000/health/ready');
  });

  it('adds package scripts for local database bootstrap', () => {
    const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as {
      scripts: Record<string, string>;
    };

    expect(packageJson.scripts['db:up']).toBe('docker compose up -d postgres redis');
    expect(packageJson.scripts['db:bootstrap']).toContain('npm run migration:run');
    expect(packageJson.scripts['docker:up']).toBe('docker compose up --build');
  });

  it('documents Redis environment variables for local and Docker runtimes', () => {
    const envExample = readFileSync('.env.example', 'utf8');
    const dockerEnvExample = readFileSync('.env.docker.example', 'utf8');

    expect(envExample).toContain('REDIS_URL=redis://localhost:6379');
    expect(dockerEnvExample).toContain('REDIS_URL=redis://redis:6379');
  });

  it('keeps Docker build context small', () => {
    expect(existsSync('.dockerignore')).toBe(true);

    const dockerIgnore = readFileSync('.dockerignore', 'utf8');

    expect(dockerIgnore).toContain('node_modules');
    expect(dockerIgnore).toContain('dist');
    expect(dockerIgnore).toContain('.env');
  });
});
