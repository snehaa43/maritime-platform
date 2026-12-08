import {
  ApiEnvSchema,
  DbEnvSchema,
  EnvValidationError,
  FrontendPublicEnvSchema,
  NodeEnv,
  validateEnv,
} from './index';

describe('validateEnv', () => {
  it('validates a complete API environment and applies defaults', () => {
    const env = validateEnv(ApiEnvSchema, {
      NODE_ENV: 'development',
      PORT: '4000',
      DATABASE_URL:
        'postgresql://user:pass@ep-demo-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require',
      SWAGGER_ENABLED: 'false',
    });

    expect(env.NODE_ENV).toBe(NodeEnv.Development);
    expect(env.PORT).toBe(4000);
    expect(env.SWAGGER_ENABLED).toBe(false);
    expect(env.CORS_ORIGINS).toBe('http://localhost:3000,http://localhost:3001');
  });

  it('throws EnvValidationError with clear field messages when DATABASE_URL is missing', () => {
    expect(() =>
      validateEnv(ApiEnvSchema, {
        NODE_ENV: 'production',
        PORT: '4000',
      }),
    ).toThrow(EnvValidationError);

    try {
      validateEnv(ApiEnvSchema, { NODE_ENV: 'production' });
    } catch (error) {
      expect(error).toBeInstanceOf(EnvValidationError);
      const err = error as EnvValidationError;
      expect(err.message).toContain('DATABASE_URL');
    }
  });

  it('requires both pooled and unpooled connection strings for DbEnvSchema', () => {
    expect(() =>
      validateEnv(DbEnvSchema, {
        DATABASE_URL: 'postgresql://user:pass@ep-demo-pooler.neon.tech/db',
      }),
    ).toThrow(EnvValidationError);
  });

  it('validates public frontend environment variables without secrets', () => {
    const env = validateEnv(FrontendPublicEnvSchema, {
      NEXT_PUBLIC_API_URL: 'http://localhost:4000',
      NEXT_PUBLIC_APP_NAME: 'Maritime Admin',
    });

    expect(env.NEXT_PUBLIC_API_URL).toBe('http://localhost:4000');
    expect(env.NEXT_PUBLIC_APP_NAME).toBe('Maritime Admin');
  });
});
