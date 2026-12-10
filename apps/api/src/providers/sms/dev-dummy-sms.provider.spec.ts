import { ConfigService } from '@nestjs/config';
import { type RedisService } from '../../redis/redis.service';
import { DevDummySmsProvider } from './dev-dummy-sms.provider';

describe('DevDummySmsProvider', () => {
  const store = new Map<string, string>();
  const mockRedis = {
    setWithTtl: jest.fn((key: string, value: string) => {
      store.set(key, value);
      return Promise.resolve();
    }),
    get: jest.fn((key: string) => Promise.resolve(store.get(key) ?? null)),
    delete: jest.fn((key: string) => {
      store.delete(key);
      return Promise.resolve();
    }),
  } as unknown as RedisService;

  beforeEach(() => {
    store.clear();
    jest.clearAllMocks();
  });

  it('stores the configured dummy OTP in Redis, validates it once, and rejects wrong codes', async () => {
    const configService = new ConfigService({
      DEV_DUMMY_OTP_CODE: '123456',
    });
    const provider = new DevDummySmsProvider(configService, mockRedis);

    const { verificationId } = await provider.sendOtp({
      countryCode: '91',
      mobileNumber: '9876543210',
      otpLength: 6,
    });
    expect(verificationId).toMatch(/^dev-mc-/);

    const bad = await provider.validateOtp({ verificationId, code: '000000' });
    expect(bad).toEqual({ valid: false, providerStatus: 'INVALID_OTP' });

    const ok = await provider.validateOtp({ verificationId, code: '123456' });
    expect(ok).toEqual({ valid: true, providerStatus: 'VERIFICATION_COMPLETED' });

    const replay = await provider.validateOtp({ verificationId, code: '123456' });
    expect(replay).toEqual({ valid: false, providerStatus: 'EXPIRED_OR_NOT_FOUND' });
  });
});
