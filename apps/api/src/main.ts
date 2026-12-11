import 'reflect-metadata';
import { type INestApplication, Logger } from '@nestjs/common';
import type { Express, Request, Response } from 'express';

let cachedApp: INestApplication | null = null;
let appInitPromise: Promise<INestApplication> | null = null;

function formatSafeStartupError(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'issues' in error) {
    const issues = (error as { issues?: unknown }).issues;
    if (Array.isArray(issues)) {
      return `Environment validation failed: ${issues.map(String).join('; ')}`;
    }
  }
  if (error instanceof Error) {
    if ('code' in error && (error as { code?: unknown }).code === 'MODULE_NOT_FOUND') {
      return error.message.split('\n')[0] ?? 'Missing module during API startup';
    }
    if (error.message.includes('DEV_AUTH_DUMMY_MODE')) {
      return error.message;
    }
    return `API initialization failed (${error.name}). Check Vercel function logs for details.`;
  }
  return 'API initialization failed. Check Vercel function logs for details.';
}

async function createConfiguredApp(): Promise<INestApplication> {
  if (cachedApp) {
    return cachedApp;
  }
  if (appInitPromise) {
    return appInitPromise;
  }

  appInitPromise = (async () => {
    const [
      { ConfigService: ConfigServiceClass },
      { NestFactory },
      { SwaggerModule },
      { default: helmet },
      { configureAppPipeline },
      { AppModule },
      { resolveAllowedCorsOrigins },
      { createOpenApiDocument },
    ] = await Promise.all([
      import('@nestjs/config'),
      import('@nestjs/core'),
      import('@nestjs/swagger'),
      import('helmet'),
      import('./app-bootstrap'),
      import('./app.module'),
      import('./config/env.config'),
      import('./openapi/openapi-document'),
    ]);

    const app = await NestFactory.create(AppModule, { abortOnError: false });
    const configService = app.get(ConfigServiceClass);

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
      const payload = {
        success: false,
        error: {
          statusCode: 500,
          code: 'API_STARTUP_FAILED',
          message: formatSafeStartupError(error),
        },
      };
      if (typeof res.status === 'function' && typeof res.json === 'function') {
        res.status(500).json(payload);
      } else {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(payload));
      }
    }
  }
}

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const { ConfigService: ConfigServiceClass } = await import('@nestjs/config');
  const app = await createConfiguredApp();
  const configService = app.get(ConfigServiceClass);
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
