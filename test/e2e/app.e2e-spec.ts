import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import { DataSource } from 'typeorm';

type HttpServer = Parameters<typeof request>[0];

const E2E_DATABASE_NAME = process.env.E2E_DATABASE_NAME ?? 'food_rescue_marketplace_e2e';

describe('API e2e', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_HOST = process.env.DATABASE_HOST ?? 'localhost';
    process.env.DATABASE_PORT = process.env.DATABASE_PORT ?? '5432';
    process.env.DATABASE_USER = process.env.DATABASE_USER ?? 'postgres';
    process.env.DATABASE_PASSWORD = process.env.DATABASE_PASSWORD ?? 'postgres';
    process.env.DATABASE_NAME = E2E_DATABASE_NAME;
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'e2e-jwt-secret';

    await recreateDatabase(E2E_DATABASE_NAME);

    const [{ AppModule }, { applyAppConfig }, { appDataSourceOptions }] = await Promise.all([
      import('../../src/app.module'),
      import('../../src/config/apply-app-config'),
      import('../../src/database/data-source'),
    ]);

    dataSource = new DataSource(appDataSourceOptions);
    await dataSource.initialize();
    await dataSource.runMigrations();
    await dataSource.destroy();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    applyAppConfig(app);
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }

    await recreateDatabase(E2E_DATABASE_NAME);
  });

  it('reports readiness from the test database', async () => {
    const response = await request(app.getHttpServer() as HttpServer).get('/health/ready').expect(200);

    expect(response.body).toMatchObject({
      success: true,
      data: {
        status: 'ready',
        database: 'ok',
      },
    });
  });

  it('registers, logs in, stores refresh token in a cookie, and serves /auth/me with bearer auth', async () => {
    const credentials = {
      name: 'E2E Consumer',
      email: 'e2e-consumer@example.com',
      password: 'StrongPass123!',
      role: 'consumer',
      phoneNumber: '+201000000111',
    };

    const registerResponse = await request(app.getHttpServer() as HttpServer)
      .post('/auth/register')
      .send(credentials)
      .expect(201);

    expect(registerResponse.body).toMatchObject({
      success: true,
      data: {
        accessToken: expect.any(String),
        user: {
          email: credentials.email,
          role: credentials.role,
        },
      },
    });
    expect(registerResponse.headers['set-cookie']).toEqual(
      expect.arrayContaining([expect.stringContaining('refreshToken=')]),
    );

    const loginResponse = await request(app.getHttpServer() as HttpServer)
      .post('/auth/login')
      .send({ email: credentials.email, password: credentials.password })
      .expect(201);

    const accessToken = loginResponse.body.data.accessToken as string;

    await request(app.getHttpServer() as HttpServer)
      .get('/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data).toMatchObject({
          email: credentials.email,
          role: credentials.role,
        });
      });
  });
});

async function recreateDatabase(databaseName: string): Promise<void> {
  if (!databaseName.endsWith('_e2e')) {
    throw new Error(`Refusing to recreate non-e2e database: ${databaseName}`);
  }

  const client = new Client({
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: Number(process.env.DATABASE_PORT ?? 5432),
    user: process.env.DATABASE_USER ?? 'postgres',
    password: process.env.DATABASE_PASSWORD ?? 'postgres',
    database: 'postgres',
  });

  await client.connect();
  await client.query(
    `
      SELECT pg_terminate_backend(pid)
      FROM pg_stat_activity
      WHERE datname = $1 AND pid <> pg_backend_pid()
    `,
    [databaseName],
  );
  await client.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
  await client.query(`CREATE DATABASE "${databaseName}"`);
  await client.end();
}
