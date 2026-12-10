import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { type Express } from 'express';
import helmet from 'helmet';
import { configureAppPipeline } from './app-bootstrap';
import { AppModule } from './app.module';
import { createOpenApiDocument } from './openapi/openapi-document';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  const expressApp = app.getHttpAdapter().getInstance() as Express;
  expressApp.set('trust proxy', 1);
  app.use(helmet());

  configureAppPipeline(app);

  const corsOrigins = configService
    .getOrThrow<string>('CORS_ORIGINS')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-csrf-token',
      'x-device-id',
      'x-request-id',
    ],
  });

  const swaggerEnabled = configService.get<boolean>('SWAGGER_ENABLED') ?? false;
  if (swaggerEnabled) {
    const documentFactory = () => createOpenApiDocument(app);
    SwaggerModule.setup('docs', app, documentFactory);
  }

  const port = configService.getOrThrow<number>('PORT');
  await app.listen(port);
  logger.log(`API listening on port ${port}`);
}

bootstrap().catch((error: unknown) => {
  console.error('API failed to start:', error);
  process.exit(1);
});
