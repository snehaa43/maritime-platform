import {
  fetchWithSessionRefresh,
  refreshBrowserSessionOnce,
  resetAuthClientMemoryForTests,
} from '../src/lib/auth-client';

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

describe('browser session auto-refresh', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetAuthClientMemoryForTests();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('coalesces concurrent 401 refresh calls into a single /v1/auth/refresh request', async () => {
    const fetchMock = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>((input) => {
      const url = requestUrl(input);
      if (url.endsWith('/v1/auth/csrf')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ success: true, data: { csrfToken: 'csrf.sig' } }),
        } as Response);
      }
      if (url.endsWith('/v1/auth/refresh')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              success: true,
              data: {
                user: { id: 'u-1', role: 'APPLICANT', email: 'seafarer.demo@example.com' },
                tokens: {
                  sessionId: 's-1',
                  accessToken: 'a-1',
                  refreshToken: 'r-1',
                  expiresAt: '2026-12-10T01:00:00.000Z',
                },
              },
            }),
        } as Response);
      }
      return Promise.reject(new Error(`Unexpected URL ${url}`));
    });

    globalThis.fetch = fetchMock;

    const [r1, r2, r3] = await Promise.all([
      refreshBrowserSessionOnce(),
      refreshBrowserSessionOnce(),
      refreshBrowserSessionOnce(),
    ]);

    expect([r1, r2, r3]).toEqual([true, true, true]);
    const calls = fetchMock.mock.calls.map(([input]) => requestUrl(input));
    expect(calls.filter((u) => u.endsWith('/v1/auth/refresh'))).toHaveLength(1);
  });

  it('retries fetchWithSessionRefresh once after a 401 when refresh succeeds', async () => {
    let protectedCallCount = 0;
    const fetchMock = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>((input) => {
      const url = requestUrl(input);
      if (url.endsWith('/v1/applicants/me/summary/pdf')) {
        protectedCallCount += 1;
        return Promise.resolve({
          ok: protectedCallCount > 1,
          status: protectedCallCount > 1 ? 200 : 401,
          json: () => Promise.resolve({}),
        } as Response);
      }
      if (url.endsWith('/v1/auth/csrf')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ success: true, data: { csrfToken: 'csrf.sig' } }),
        } as Response);
      }
      if (url.endsWith('/v1/auth/refresh')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              success: true,
              data: {
                user: { id: 'u-1', role: 'APPLICANT', email: 'seafarer.demo@example.com' },
                tokens: {
                  sessionId: 's-1',
                  accessToken: 'a-2',
                  refreshToken: 'r-2',
                  expiresAt: '2026-12-10T01:00:00.000Z',
                },
              },
            }),
        } as Response);
      }
      return Promise.reject(new Error(`Unexpected URL ${url}`));
    });

    globalThis.fetch = fetchMock;

    const response = await fetchWithSessionRefresh(
      'http://localhost:4000/v1/applicants/me/summary/pdf',
    );
    expect(response.status).toBe(200);
    expect(protectedCallCount).toBe(2);
  });
});
