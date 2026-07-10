import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import { io, Socket } from 'socket.io-client';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { NotificationsService } from '../../src/modules/notifications/notifications.service';
import { OrderStatus } from '../../src/modules/orders/entities/order.entity';

type HttpServer = Parameters<typeof request>[0];

const E2E_DATABASE_NAME = process.env.E2E_DATABASE_NAME ?? 'food_rescue_marketplace_e2e';
const E2E_TIMEOUT_MS = 30_000;

jest.setTimeout(E2E_TIMEOUT_MS);

describe('API e2e', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let appUrl: string;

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
    await app.listen(0);
    appUrl = await app.getUrl();
  }, E2E_TIMEOUT_MS);

  afterAll(async () => {
    if (app) {
      await app.close();
    }

    await recreateDatabase(E2E_DATABASE_NAME);
  });

  it('reports readiness from the test database', async () => {
    const response = await request(app.getHttpServer() as HttpServer)
      .get('/api/v1/health/ready')
      .set('x-request-id', 'e2e-request-1')
      .expect(200);

    expect(response.body).toMatchObject({
      success: true,
      data: {
        status: 'ready',
        database: 'ok',
      },
      meta: {
        requestId: 'e2e-request-1',
      },
    });
    expect(response.headers['x-request-id']).toBe('e2e-request-1');
  });

  it('registers, logs in, stores refresh token in a cookie, and serves /api/v1/auth/me with bearer auth', async () => {
    const credentials = {
      name: 'E2E Consumer',
      email: 'e2e-consumer@example.com',
      password: 'StrongPass123!',
      role: 'consumer',
      phoneNumber: '+201000000111',
    };

    const registerResponse = await request(app.getHttpServer() as HttpServer)
      .post('/api/v1/auth/register')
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
      .post('/api/v1/auth/login')
      .send({ email: credentials.email, password: credentials.password })
      .expect(201);

    const accessToken = loginResponse.body.data.accessToken as string;

    await request(app.getHttpServer() as HttpServer)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data).toMatchObject({
          email: credentials.email,
          role: credentials.role,
        });
      });
  });

  it('connects an authenticated socket and receives order status notifications', async () => {
    const credentials = {
      name: 'Socket Consumer',
      email: 'socket-consumer@example.com',
      password: 'StrongPass123!',
      role: 'consumer',
      phoneNumber: '+201000000222',
    };

    const registerResponse = await request(app.getHttpServer() as HttpServer)
      .post('/api/v1/auth/register')
      .send(credentials)
      .expect(201);

    const accessToken = registerResponse.body.data.accessToken as string;
    const consumerId = registerResponse.body.data.user.id as string;
    const socket = io(appUrl, {
      auth: { token: accessToken },
      transports: ['websocket'],
      reconnection: false,
    });

    try {
      await waitForSocketConnect(socket);

      const eventPromise = waitForSocketEvent(socket, 'order.status_changed');
      app.get(NotificationsService).emitOrderStatusChanged({
        orderId: 'order-1',
        consumerId,
        previousStatus: OrderStatus.PENDING,
        status: OrderStatus.PAID,
        message: 'Order paid and ready for pickup',
        timestamp: '2026-07-10T12:00:00.000Z',
      });

      await expect(eventPromise).resolves.toMatchObject({
        orderId: 'order-1',
        consumerId,
        previousStatus: OrderStatus.PENDING,
        status: OrderStatus.PAID,
        message: 'Order paid and ready for pickup',
      });
    } finally {
      socket.disconnect();
    }
  });
});

function waitForSocketConnect(socket: Socket): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Socket connection timed out'));
    }, 3000);

    socket.once('connect', () => {
      clearTimeout(timeout);
      resolve();
    });
    socket.once('connect_error', (error: Error) => {
      clearTimeout(timeout);
      reject(error);
    });
  });
}

function waitForSocketEvent<T>(socket: Socket, eventName: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(`Socket event ${eventName} timed out`));
    }, 3000);

    socket.once(eventName, (payload: T) => {
      clearTimeout(timeout);
      resolve(payload);
    });
  });
}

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
