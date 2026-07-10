import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

export function createSwaggerDocument(app: INestApplication): OpenAPIObject {
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Food Rescue Marketplace API')
    .setDescription('Egypt-first surplus food marketplace backend APIs with Arabic and English support.')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();

  return SwaggerModule.createDocument(app, swaggerConfig);
}

export function setupSwagger(app: INestApplication): void {
  SwaggerModule.setup('api/docs', app, createSwaggerDocument(app));
}
