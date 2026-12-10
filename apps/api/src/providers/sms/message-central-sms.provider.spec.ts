import { type ConfigService } from '@nestjs/config';
import { type RedisService } from '../../redis/redis.service';
import { MessageCentralSmsProvider } from './message-central-sms.provider';

describe('MessageCentralSmsProvider', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('caches authToken in Redis, sends v3 OTP, and validates OTP', async () => {
    const redisStore = new Map<string, string>();
    const redisMock = {
      get: jest.fn((key: string) => Promise.resolve(redisStore.get(key) ?? null)),
      setWithTtl: jest.fn((key: string, val: string) => {
        redisStore.set(key, val);
        return Promise.resolve();
      }),
      acquireLock: jest.fn().mockResolvedValue(true),
      delete: jest.fn((key: string) => {
        redisStore.delete(key);
        return Promise.resolve();
      }),
    } as unknown as RedisService;

    const configMock = {
      get: (key: string) => {
        if (key === 'MESSAGE_CENTRAL_CUSTOMER_ID') return 'cust-123';
        if (key === 'MESSAGE_CENTRAL_KEY') return 'YmFzZTY0a2V5';
        return undefined;
      },
    } as unknown as ConfigService;

    const fetchMock: typeof fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ status: 200, token: 'mc-token-1' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            responseCode: 200,
            data: { verificationId: 'ver-999' },
          }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            responseCode: 200,
            data: { verificationStatus: 'VERIFICATION_COMPLETED' },
          }),
      });

    globalThis.fetch = fetchMock;

    const provider = new MessageCentralSmsProvider(configMock, redisMock);
    const sent = await provider.sendOtp({
      countryCode: '91',
      mobileNumber: '9876543210',
      otpLength: 6,
    });
    expect(sent.verificationId).toBe('ver-999');

    // Second call uses cached token from Redis (does not re-call /auth/v1/authentication/token)
    const validated = await provider.validateOtp({
      verificationId: 'ver-999',
      code: '123456',
    });
    expect(validated.valid).toBe(true);
    expect(validated.providerStatus).toBe('VERIFICATION_COMPLETED');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
