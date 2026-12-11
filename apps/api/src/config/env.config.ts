import type { ConfigService } from '@nestjs/config';
import { ApiEnvSchema, NodeEnv, validateEnv } from '@maritime/validation';

export function validateApiEnv(rawConfig: Record<string, unknown>): Record<string, unknown> {
  const validated = validateEnv(ApiEnvSchema, rawConfig);
  if (
    validated.NODE_ENV === NodeEnv.Production &&
    validated.DEV_AUTH_DUMMY_MODE &&
    !validated.ALLOW_DEMO_DEPLOYMENT
  ) {
    throw new Error('DEV_AUTH_DUMMY_MODE cannot be enabled when NODE_ENV=production.');
  }
  return { ...validated };
}

export function resolveAllowedCorsOrigins(configService: ConfigService): string[] {
  const configured = configService
    .getOrThrow<string>('CORS_ORIGINS')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  const origins = new Set(configured);
  for (const envKey of ['VERCEL_URL', 'VERCEL_BRANCH_URL', 'VERCEL_PROJECT_PRODUCTION_URL']) {
    const rawHost = process.env[envKey]?.trim();
    if (rawHost) {
      const normalized = rawHost.startsWith('http') ? rawHost : `https://${rawHost}`;
      origins.add(normalized);
    }
  }
  return [...origins];
}
