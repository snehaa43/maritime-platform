import { getWebEnv } from './env';

describe('getWebEnv', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('validates public web environment defaults without database credentials', () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    delete process.env.NEXT_PUBLIC_APP_NAME;

    const env = getWebEnv();
    expect(env.NEXT_PUBLIC_API_URL).toBe('http://localhost:4000');
    expect(env.NEXT_PUBLIC_APP_NAME).toBe('Maritime Recruitment Platform');
  });

  it('rejects invalid NEXT_PUBLIC_API_URL values', () => {
    process.env.NEXT_PUBLIC_API_URL = 'not-a-url';
    expect(() => getWebEnv()).toThrow('Environment validation failed');
  });
});
