import {
  ApiEnvSchema,
  DbEnvSchema,
  EnvValidationError,
  FrontendPublicEnvSchema,
  NodeEnv,
  validateEnv,
} from './index';

describe('validateEnv', () => {
  const validSecrets = {
    REDIS_URL: 'redis://127.0.0.1:6379',
    JWT_ACCESS_SECRET: 'a'.repeat(64),
    JWT_REFRESH_SECRET: 'b'.repeat(64),
    OTP_HMAC_SECRET: 'c'.repeat(64),
    TOTP_ENCRYPTION_KEY: 'd'.repeat(64),
    CSRF_SECRET: 'e'.repeat(64),
  };

  it('validates a complete API environment and applies defaults', () => {
    const env = validateEnv(ApiEnvSchema, {
      NODE_ENV: 'development',
      PORT: '4000',
      DATABASE_URL:
        'postgresql://user:pass@ep-demo-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require',
      SWAGGER_ENABLED: 'false',
      ...validSecrets,
    });

    expect(env.NODE_ENV).toBe(NodeEnv.Development);
    expect(env.PORT).toBe(4000);
    expect(env.SWAGGER_ENABLED).toBe(false);
    expect(env.CORS_ORIGINS).toBe('http://localhost:3000,http://localhost:3001');
    expect(env.SMS_ALLOWED_COUNTRY_CODES).toBe('91');
    expect(env.SMS_DAILY_GLOBAL_CAP).toBe(500);
  });

  it('throws EnvValidationError with clear field messages when DATABASE_URL or REDIS_URL is missing', () => {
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
      expect(err.message).toContain('REDIS_URL');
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
    expect(env.NEXT_PUBLIC_DEMO_AUTH_ENABLED).toBe(false);
  });

  it('parses dev dummy mode flags and rejects invalid 6-digit DEV_DUMMY_OTP_CODE', () => {
    const devEnv = validateEnv(ApiEnvSchema, {
      NODE_ENV: 'development',
      DATABASE_URL:
        'postgresql://user:pass@ep-demo-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require',
      DEV_AUTH_DUMMY_MODE: 'true',
      DEV_DUMMY_OTP_CODE: '123456',
      ...validSecrets,
    });
    expect(devEnv.DEV_AUTH_DUMMY_MODE).toBe(true);
    expect(devEnv.DEV_DUMMY_OTP_CODE).toBe('123456');

    expect(() =>
      validateEnv(ApiEnvSchema, {
        NODE_ENV: 'development',
        DATABASE_URL:
          'postgresql://user:pass@ep-demo-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require',
        DEV_DUMMY_OTP_CODE: 'abc',
        ...validSecrets,
      }),
    ).toThrow(EnvValidationError);
  });
});
