import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ApiExceptionFilter } from '../common/http/api-exception.filter';
import { ApiResponseInterceptor } from '../common/http/api-response.interceptor';
import { buildCorsOptions } from './cors.config';
import { applySecurityConfig } from './security.config';
import { setupSwagger } from './swagger.config';

export function applyAppConfig(app: INestApplication): void {
  applySecurityConfig(app);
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
