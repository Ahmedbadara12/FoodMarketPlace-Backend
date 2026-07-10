import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ApiExceptionFilter } from '../common/http/api-exception.filter';
import { ApiResponseInterceptor } from '../common/http/api-response.interceptor';
import { RequestIdMiddleware } from '../common/http/request-id.middleware';
import { RequestLoggingMiddleware } from '../common/http/request-logging.middleware';
import { applyApiVersioning } from './api-versioning.config';
import { buildCorsOptions } from './cors.config';
import { applySecurityConfig } from './security.config';
import { setupSwagger } from './swagger.config';

export function applyAppConfig(app: INestApplication): void {
  applySecurityConfig(app);
  applyApiVersioning(app);
  app.use(new RequestIdMiddleware().use);
  app.use(new RequestLoggingMiddleware().use);
  app.enableCors(buildCorsOptions());
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useGlobalInterceptors(new ApiResponseInterceptor());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  setupSwagger(app);
}
