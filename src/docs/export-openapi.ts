import { writeFileSync } from 'fs';
import { mkdir } from 'fs/promises';
import { join } from 'path';
import { NestFactory } from '@nestjs/core';
import { applyApiVersioning } from '../config/api-versioning.config';
import { createSwaggerDocument } from '../config/swagger.config';
import { DocsOnlyModule } from './docs-only.module';

async function exportOpenApi(): Promise<void> {
  const app = await NestFactory.create(DocsOnlyModule, { logger: false });
  applyApiVersioning(app);
  const document = createSwaggerDocument(app);
  const outputDirectory = join(process.cwd(), 'openapi');
  const outputPath = join(outputDirectory, 'openapi.json');

  await mkdir(outputDirectory, { recursive: true });
  writeFileSync(outputPath, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
  await app.close();
}

void exportOpenApi();
