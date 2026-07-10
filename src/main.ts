import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { applyAppConfig } from './config/apply-app-config';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  app.use(cookieParser());
  applyAppConfig(app);

  const port = configService.get<number>('PORT', 3000);
  await app.listen(port);
}

void bootstrap();
