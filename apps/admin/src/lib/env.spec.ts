import { getAdminEnv } from './env';

describe('getAdminEnv', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('validates public admin environment defaults without database credentials', () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    delete process.env.NEXT_PUBLIC_APP_NAME;

    const env = getAdminEnv();
    expect(env.NEXT_PUBLIC_API_URL).toBe('http://localhost:4000');
    expect(env.NEXT_PUBLIC_APP_NAME).toBe('Maritime Admin Portal');
  });

  it('rejects invalid NEXT_PUBLIC_API_URL values', () => {
    process.env.NEXT_PUBLIC_API_URL = 'invalid-url';
    expect(() => getAdminEnv()).toThrow('Environment validation failed');
  });
});
