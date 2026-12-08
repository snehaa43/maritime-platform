import { ApiEnvSchema, validateEnv } from '@maritime/validation';

export function validateApiEnv(rawConfig: Record<string, unknown>): Record<string, unknown> {
  const validated = validateEnv(ApiEnvSchema, rawConfig);
  return { ...validated };
}
