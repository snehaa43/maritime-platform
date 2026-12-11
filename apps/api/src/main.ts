import 'reflect-metadata';
import { type INestApplication, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { type Express, type Request, type Response } from 'express';
import helmet from 'helmet';
import { configureAppPipeline } from './app-bootstrap';
import { AppModule } from './app.module';
import { resolveAllowedCorsOrigins } from './config/env.config';
import { createOpenApiDocument } from './openapi/openapi-document';

let cachedApp: INestApplication | null = null;
let appInitPromise: Promise<INestApplication> | null = null;

async function createConfiguredApp(): Promise<INestApplication> {
  if (cachedApp) {
    return cachedApp;
  }
  if (appInitPromise) {
    return appInitPromise;
  }

  appInitPromise = (async () => {
    const app = await NestFactory.create(AppModule);
    const configService = app.get(ConfigService);

    const expressApp = app.getHttpAdapter().getInstance() as Express;
    expressApp.set('trust proxy', 1);
    app.use(helmet());

    configureAppPipeline(app);

    const corsOrigins = resolveAllowedCorsOrigins(configService);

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

    await app.init();
    cachedApp = app;
    return app;
  })().catch((error: unknown) => {
    appInitPromise = null;
    throw error;
  });

  return appInitPromise;
}

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const app = await createConfiguredApp();
    const expressApp = app.getHttpAdapter().getInstance() as Express;
    await new Promise<void>((resolve, reject) => {
      res.once('finish', resolve);
      res.once('close', resolve);
      res.once('error', reject);
      expressApp(req, res);
    });
  } catch (error: unknown) {
    console.error('Vercel API handler error:', error);
    if (!res.headersSent) {
      const message = error instanceof Error ? error.message : 'Internal server error';
      res.status(500).json({
        success: false,
        error: {
          statusCode: 500,
          code: 'API_STARTUP_FAILED',
          message,
        },
      });
    }
  }
}

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await createConfiguredApp();
  const configService = app.get(ConfigService);
  const port = configService.getOrThrow<number>('PORT');
  await app.listen(port);
  logger.log(`API listening on port ${port}`);
}

if (!process.env.VERCEL) {
  bootstrap().catch((error: unknown) => {
    console.error('API failed to start:', error);
    process.exit(1);
  });
}
