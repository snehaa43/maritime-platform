import { type ApiClientError, createApiClient } from './client';

describe('createApiClient', () => {
  it('fetches and returns health envelope from /v1/health', async () => {
    const mockFetch: typeof fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () =>
        Promise.resolve({
          success: true,
          data: {
            status: 'ok',
            database: 'up',
            version: '0.1.0',
            timestamp: '2026-12-08T09:00:00.000Z',
            uptimeSeconds: 1.2,
          },
          meta: {
            timestamp: '2026-12-08T09:00:00.000Z',
            requestId: 'req-1',
          },
        }),
    });

    const client = createApiClient({
      baseUrl: 'http://localhost:4000/',
      fetchImpl: mockFetch,
    });

    const result = await client.getHealth();
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:4000/v1/health', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    });
    expect(result.data.status).toBe('ok');
    expect(result.data.database).toBe('up');
  });

  it('sends CSRF and device headers on POST auth mutations', async () => {
    const mockFetch = jest
      .fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()
      .mockResolvedValue({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            success: true,
            data: {
              otpId: 'otp-1',
              channel: 'EMAIL',
              maskedTarget: 'se***@example.com',
              expiresAt: '2026-12-10T10:00:00.000Z',
              resendCooldownSeconds: 60,
            },
            meta: {
              timestamp: '2026-12-10T09:55:00.000Z',
              requestId: 'req-otp',
            },
          }),
      } as Response);

    const client = createApiClient({
      baseUrl: 'http://localhost:4000',
      fetchImpl: mockFetch,
      getCsrfToken: () => 'csrf-abc',
      getDeviceId: () => 'device-123456',
    });

    const res = await client.startLoginOtp({
      channel: 'EMAIL',
      email: 'seafarer@example.com',
    });

    expect(res.data.otpId).toBe('otp-1');
    const [url, init] = mockFetch.mock.calls[0] ?? [];
    expect(url).toBe('http://localhost:4000/v1/auth/login/otp/start');
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('include');
    const headers = init?.headers as Record<string, string> | undefined;
    expect(headers?.['x-csrf-token']).toBe('csrf-abc');
    expect(headers?.['x-device-id']).toBe('device-123456');
    expect(headers?.['Content-Type']).toBe('application/json');
  });

  it('throws ApiClientError with parsed error envelope on non-2xx responses', async () => {
    const mockFetch: typeof fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: () =>
        Promise.resolve({
          success: false,
          error: {
            statusCode: 503,
            code: 'DATABASE_UNAVAILABLE',
            message: 'Database connectivity check failed',
          },
          meta: {
            timestamp: '2026-12-08T09:00:00.000Z',
            path: '/v1/health',
            requestId: 'req-2',
          },
        }),
    });

    const client = createApiClient({
      baseUrl: 'http://localhost:4000',
      fetchImpl: mockFetch,
    });

    await expect(client.getHealth()).rejects.toMatchObject({
      name: 'ApiClientError',
      statusCode: 503,
      message: 'Database connectivity check failed',
    } satisfies Partial<ApiClientError>);
  });

  it('refreshes once via onUnauthorized when a request returns 401', async () => {
    const mockFetch = jest
      .fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () =>
          Promise.resolve({
            success: false,
            error: { statusCode: 401, code: 'UNAUTHORIZED', message: 'Expired' },
            meta: { timestamp: '2026-12-10T00:00:00.000Z', path: '/v1/auth/me', requestId: 'r1' },
          }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            success: true,
            data: {
              status: 'ok',
              database: 'up',
              version: '0.1.0',
              timestamp: '2026-12-10T00:00:00.000Z',
              uptimeSeconds: 1,
            },
            meta: { timestamp: '2026-12-10T00:00:00.000Z', requestId: 'r2' },
          }),
      } as Response);

    const onUnauthorized = jest.fn().mockResolvedValue(true);
    const client = createApiClient({
      baseUrl: 'http://localhost:4000',
      fetchImpl: mockFetch,
      onUnauthorized,
    });

    const result = await client.getHealth();
    expect(result.data.status).toBe('ok');
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});
