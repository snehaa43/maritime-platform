import { FrontendPublicEnvSchema, validateEnv } from '@maritime/validation';

export function getWebEnv(): FrontendPublicEnvSchema {
  return validateEnv(FrontendPublicEnvSchema, {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME ?? 'Maritime Recruitment Platform',
  });
}
