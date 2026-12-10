import { FrontendPublicEnvSchema, validateEnv } from '@maritime/validation';

export function isDemoAuthEnabled(): boolean {
  const raw = process.env.NEXT_PUBLIC_DEMO_AUTH_ENABLED?.trim().toLowerCase();
  return raw === 'true' || raw === '1';
}

export function getWebEnv(): FrontendPublicEnvSchema {
  return validateEnv(FrontendPublicEnvSchema, {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME ?? 'Maritime Recruitment Platform',
    NEXT_PUBLIC_DEMO_AUTH_ENABLED: process.env.NEXT_PUBLIC_DEMO_AUTH_ENABLED ?? 'false',
  });
}
