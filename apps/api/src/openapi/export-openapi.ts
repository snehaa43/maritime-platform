import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { API_FEATURE_MODULES, configureAppPipeline } from '../app-bootstrap';
import { AuditModule } from '../audit/audit.module';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { FakeEmailProvider } from '../providers/email/fake-email.provider';
import { EMAIL_PROVIDER } from '../providers/email/email-provider.interface';
import { ProvidersModule } from '../providers/providers.module';
import { FakeSmsProvider } from '../providers/sms/fake-sms.provider';
import { SMS_PROVIDER } from '../providers/sms/sms-provider.interface';
import { RedisModule } from '../redis/redis.module';
import { RedisService } from '../redis/redis.service';
import { createOpenApiDocument } from './openapi-document';

async function exportOpenApi(): Promise<void> {
  const dummyValues: Record<string, string | number | boolean> = {
    NODE_ENV: 'test',
    PORT: 4000,
    CORS_ORIGINS: 'http://localhost:3000,http://localhost:3001',
    APP_WEB_URL: 'http://localhost:3000',
    APP_ADMIN_URL: 'http://localhost:3001',
    SWAGGER_ENABLED: false,
    JWT_ACCESS_SECRET: '0'.repeat(64),
    JWT_REFRESH_SECRET: '1'.repeat(64),
    OTP_HMAC_SECRET: '2'.repeat(64),
    TOTP_ENCRYPTION_KEY: '3'.repeat(64),
    CSRF_SECRET: '4'.repeat(64),
    ADMIN_COOKIE_NAME: 'mp_admin_access',
    ADMIN_REFRESH_COOKIE_NAME: 'mp_admin_refresh',
    SMS_ALLOWED_COUNTRY_CODES: '91',
    SMS_DAILY_GLOBAL_CAP: 500,
  };

  const moduleRef = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        ignoreEnvFile: true,
        load: [() => dummyValues],
      }),
      PrismaModule,
      RedisModule,
      AuditModule,
      ProvidersModule,
      ...API_FEATURE_MODULES,
    ],
  })
    .overrideProvider(PrismaService)
    .useValue({ checkHealth: () => Promise.resolve(true) })
    .overrideProvider(RedisService)
    .useValue({})
    .overrideProvider(EMAIL_PROVIDER)
    .useValue(new FakeEmailProvider())
    .overrideProvider(SMS_PROVIDER)
    .useValue(new FakeSmsProvider())
    .compile();

  const app = moduleRef.createNestApplication();
  configureAppPipeline(app);
  await app.init();

  try {
    const document = createOpenApiDocument(app);
    const outputPath = resolve(__dirname, '../../openapi.json');
    writeFileSync(outputPath, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
    console.info(`Exported OpenAPI specification to ${outputPath}`);
  } finally {
    await app.close();
  }
}

exportOpenApi().catch((error: unknown) => {
  console.error('Failed to export OpenAPI specification:', error);
  process.exit(1);
});
