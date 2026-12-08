import { type INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { GlobalHttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from './common/interceptors/response-envelope.interceptor';
import { HealthModule } from './health/health.module';

/**
 * Feature modules included in the API surface.
 * Shared between AppModule and offline OpenAPI export so contracts cannot drift.
 */
export const API_FEATURE_MODULES = [HealthModule] as const;

export function configureAppPipeline(app: INestApplication): void {
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new GlobalHttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseEnvelopeInterceptor());
}
