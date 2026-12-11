import { FrontendPublicEnvSchema, validateEnv } from '@maritime/validation';

export function isDemoAuthEnabled(): boolean {
  const raw = process.env.NEXT_PUBLIC_DEMO_AUTH_ENABLED?.trim().toLowerCase();
  return raw === 'true' || raw === '1';
}

function resolveDefaultServerApiUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) {
    return configured;
  }
  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (vercelHost) {
    return vercelHost.startsWith('http') ? vercelHost : `https://${vercelHost}`;
  }
  return 'http://localhost:4000';
}

export function getWebEnv(): FrontendPublicEnvSchema {
  return validateEnv(FrontendPublicEnvSchema, {
    NEXT_PUBLIC_API_URL: resolveDefaultServerApiUrl(),
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME ?? 'Maritime Recruitment Platform',
    NEXT_PUBLIC_DEMO_AUTH_ENABLED: process.env.NEXT_PUBLIC_DEMO_AUTH_ENABLED ?? 'false',
  });
}
