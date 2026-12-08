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
    });
    expect(result.data.status).toBe('ok');
    expect(result.data.database).toBe('up');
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
});
