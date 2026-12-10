import { validateApiEnv } from './env.config';

describe('validateApiEnv', () => {
  const baseEnv = {
    DATABASE_URL:
      'postgresql://user:pass@ep-demo-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require',
    REDIS_URL: 'redis://127.0.0.1:6379',
    JWT_ACCESS_SECRET: 'a'.repeat(64),
    JWT_REFRESH_SECRET: 'b'.repeat(64),
    OTP_HMAC_SECRET: 'c'.repeat(64),
    TOTP_ENCRYPTION_KEY: 'd'.repeat(64),
    CSRF_SECRET: 'e'.repeat(64),
  };

  it('rejects DEV_AUTH_DUMMY_MODE=true when NODE_ENV=production', () => {
    expect(() =>
      validateApiEnv({
        ...baseEnv,
        NODE_ENV: 'production',
        DEV_AUTH_DUMMY_MODE: 'true',
      }),
    ).toThrow('DEV_AUTH_DUMMY_MODE cannot be enabled when NODE_ENV=production.');
  });

  it('allows DEV_AUTH_DUMMY_MODE=true in development', () => {
    const validated = validateApiEnv({
      ...baseEnv,
      NODE_ENV: 'development',
      DEV_AUTH_DUMMY_MODE: 'true',
      DEV_DUMMY_OTP_CODE: '123456',
    });

    expect(validated['DEV_AUTH_DUMMY_MODE']).toBe(true);
    expect(validated['DEV_DUMMY_OTP_CODE']).toBe('123456');
  });
});
