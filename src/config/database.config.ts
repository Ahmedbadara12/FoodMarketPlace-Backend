import { registerAs } from '@nestjs/config';
import { type TypeOrmModuleOptions } from '@nestjs/typeorm';
import { appDataSourceOptions } from '../database/data-source';

export const databaseConfig = registerAs(
  'database',
  (): TypeOrmModuleOptions => ({
    ...appDataSourceOptions,
    host: process.env.DATABASE_HOST ?? appDataSourceOptions.host,
    port: Number(process.env.DATABASE_PORT ?? appDataSourceOptions.port),
    username: process.env.DATABASE_USER ?? appDataSourceOptions.username,
    password: process.env.DATABASE_PASSWORD ?? appDataSourceOptions.password,
    database: process.env.DATABASE_NAME ?? appDataSourceOptions.database,
    ssl:
      process.env.DATABASE_SSL === 'true'
        ? {
            rejectUnauthorized: false,
          }
        : false,
  }),
);
