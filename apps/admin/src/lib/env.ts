import { FrontendPublicEnvSchema, validateEnv } from '@maritime/validation';

function resolveDefaultAdminApiUrl(): string {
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

export function getAdminEnv(): FrontendPublicEnvSchema {
  return validateEnv(FrontendPublicEnvSchema, {
    NEXT_PUBLIC_API_URL: resolveDefaultAdminApiUrl(),
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME ?? 'Maritime Admin Portal',
  });
}
