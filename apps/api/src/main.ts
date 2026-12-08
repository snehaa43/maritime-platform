import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { configureAppPipeline } from './app-bootstrap';
import { AppModule } from './app.module';
import { createOpenApiDocument } from './openapi/openapi-document';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  configureAppPipeline(app);

  const corsOrigins = configService
    .getOrThrow<string>('CORS_ORIGINS')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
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
