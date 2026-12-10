import { type INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AdminModule } from './admin/admin.module';
import { AdminAuthModule } from './admin-auth/admin-auth.module';
import { ApplicationsModule } from './applications/applications.module';
import { AuthModule } from './auth/auth.module';
import { GlobalHttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseEnvelopeInterceptor } from './common/interceptors/response-envelope.interceptor';
import { CompaniesModule } from './companies/companies.module';
import { HealthModule } from './health/health.module';
import { JobsModule } from './jobs/jobs.module';
import { LookupsModule } from './lookups/lookups.module';
import { ProfilesModule } from './profiles/profiles.module';
import { StorageModule } from './storage/storage.module';

/**
 * Feature modules included in the API surface.
 * Shared between AppModule and offline OpenAPI export so contracts cannot drift.
 */
export const API_FEATURE_MODULES = [
  HealthModule,
  AuthModule,
  AdminAuthModule,
  AdminModule,
  StorageModule,
  CompaniesModule,
  LookupsModule,
  ProfilesModule,
  JobsModule,
  ApplicationsModule,
] as const;

export function configureAppPipeline(app: INestApplication): void {
  app.use(cookieParser());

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
