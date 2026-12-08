import type { components, paths } from './generated/openapi';

export type { components, paths };

export type HealthEnvelope = components['schemas']['HealthEnvelopeDto'];
export type HealthStatus = components['schemas']['HealthStatusDto'];

export interface ApiClientErrorBody {
  success: false;
  error: {
    statusCode: number;
    code: string;
    message: string;
    details?: unknown;
  };
  meta: {
    timestamp: string;
    path: string;
    requestId: string;
  };
}

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly body: ApiClientErrorBody | null;

  constructor(statusCode: number, message: string, body: ApiClientErrorBody | null = null) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.body = body;
  }
}

export interface CreateApiClientOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export interface ApiClient {
  getHealth(): Promise<HealthEnvelope>;
}

/**
 * Typed native fetch client backed by OpenAPI-generated types from @maritime/api.
 */
export function createApiClient(options: CreateApiClientOptions): ApiClient {
  const normalizedBaseUrl = options.baseUrl.replace(/\/+$/, '');
  const fetchFn = options.fetchImpl ?? globalThis.fetch;

  async function requestJson<TResponse>(path: keyof paths): Promise<TResponse> {
    const response = await fetchFn(`${normalizedBaseUrl}${path}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      let errorBody: ApiClientErrorBody | null = null;
      try {
        errorBody = (await response.json()) as ApiClientErrorBody;
      } catch {
        errorBody = null;
      }
      const message = errorBody?.error?.message ?? `Request failed with status ${response.status}`;
      throw new ApiClientError(response.status, message, errorBody);
    }

    return (await response.json()) as TResponse;
  }

  return {
    getHealth() {
      return requestJson<HealthEnvelope>('/v1/health');
    },
  };
}
