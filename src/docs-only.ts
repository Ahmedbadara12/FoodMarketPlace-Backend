import { NestFactory } from '@nestjs/core';
import { applyApiVersioning } from './config/api-versioning.config';
import { buildCorsOptions } from './config/cors.config';
import { setupSwagger } from './config/swagger.config';
import { DocsOnlyModule } from './docs/docs-only.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(DocsOnlyModule);
  applyApiVersioning(app);
  app.enableCors(buildCorsOptions());
  setupSwagger(app);

  await app.listen(3000);
}

void bootstrap();
