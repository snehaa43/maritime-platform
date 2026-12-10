import { ApiEnvSchema, NodeEnv, validateEnv } from '@maritime/validation';

export function validateApiEnv(rawConfig: Record<string, unknown>): Record<string, unknown> {
  const validated = validateEnv(ApiEnvSchema, rawConfig);
  if (validated.NODE_ENV === NodeEnv.Production && validated.DEV_AUTH_DUMMY_MODE) {
    throw new Error('DEV_AUTH_DUMMY_MODE cannot be enabled when NODE_ENV=production.');
  }
  return { ...validated };
}
