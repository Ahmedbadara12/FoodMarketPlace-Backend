import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

const DEFAULT_FRONTEND_ORIGINS = ['http://localhost:4200', 'http://localhost:8100'];

export interface CorsEnvironment {
  CORS_ORIGINS?: string;
}

export function buildCorsOptions(env: CorsEnvironment = process.env): CorsOptions {
  const configuredOrigins = env.CORS_ORIGINS?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    origin: configuredOrigins?.length ? configuredOrigins : DEFAULT_FRONTEND_ORIGINS,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept-Language'],
  };
}
