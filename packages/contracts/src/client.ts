import type { components, paths } from './generated/openapi';

export type { components, paths };

export type HealthEnvelope = components['schemas']['HealthEnvelopeDto'];
export type HealthStatus = components['schemas']['HealthStatusDto'];
export type CsrfEnvelope = components['schemas']['CsrfEnvelopeDto'];
export type OtpIssuedEnvelope = components['schemas']['OtpIssuedEnvelopeDto'];
export type AuthSessionEnvelope = components['schemas']['AuthSessionEnvelopeDto'];
export type AuthUser = components['schemas']['AuthUserDto'];
export type ActiveSession = components['schemas']['ActiveSessionDto'];
export type MeEnvelope = components['schemas']['MeEnvelopeDto'];
export type LogoutEnvelope = components['schemas']['LogoutEnvelopeDto'];

export type ProfileLookupsEnvelope = components['schemas']['ProfileLookupsEnvelopeDto'];
export type DepartmentLookup = components['schemas']['DepartmentLookupDto'];
export type RankLookup = components['schemas']['RankLookupDto'];
export type VesselTypeLookup = components['schemas']['VesselTypeLookupDto'];
export type ApplicantProfileEnvelope = components['schemas']['ApplicantProfileEnvelopeDto'];
export type ApplicantProfile = components['schemas']['ApplicantProfileDto'];
export type UpsertApplicantProfileInput = components['schemas']['ApiUpsertApplicantProfileDto'];
export type SeaServiceItem = components['schemas']['SeaServiceItemDto'];
export type SeaServiceListEnvelope = components['schemas']['SeaServiceListEnvelopeDto'];
export type SeaServiceSingleEnvelope = components['schemas']['SeaServiceSingleEnvelopeDto'];
export type CreateSeaServiceInput = components['schemas']['ApiCreateSeaServiceDto'];
export type UpdateSeaServiceInput = components['schemas']['ApiUpdateSeaServiceDto'];
export type DeleteSeaServiceEnvelope = components['schemas']['DeleteSeaServiceEnvelopeDto'];
export type ProfileSummaryEnvelope = components['schemas']['ProfileSummaryEnvelopeDto'];
export type ProfileSummaryData = components['schemas']['ProfileSummaryDataDto'];

export type StartRegistrationInput = components['schemas']['ApiStartRegistrationOtpDto'];
export type VerifyRegistrationInput = components['schemas']['ApiVerifyRegistrationOtpDto'];
export type StartLoginOtpInput = components['schemas']['ApiStartLoginOtpDto'];
export type VerifyLoginOtpInput = components['schemas']['ApiVerifyLoginOtpDto'];
export type LoginWithPasswordInput = components['schemas']['ApiLoginWithPasswordDto'];
export type StartLinkIdentifierInput = components['schemas']['ApiStartLinkIdentifierDto'];
export type VerifyLinkIdentifierInput = components['schemas']['ApiVerifyLinkIdentifierDto'];
export type SetPasswordInput = components['schemas']['ApiSetPasswordDto'];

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
  getCsrfToken?: () => string | undefined;
  getDeviceId?: () => string | undefined;
  getAccessToken?: () => string | undefined;
}

export interface ApiClient {
  getHealth(): Promise<HealthEnvelope>;
  getCsrfToken(): Promise<CsrfEnvelope>;
  startRegistration(input: StartRegistrationInput): Promise<OtpIssuedEnvelope>;
  verifyRegistration(input: VerifyRegistrationInput): Promise<AuthSessionEnvelope>;
  startLoginOtp(input: StartLoginOtpInput): Promise<OtpIssuedEnvelope>;
  verifyLoginOtp(input: VerifyLoginOtpInput): Promise<AuthSessionEnvelope>;
  loginWithPassword(input: LoginWithPasswordInput): Promise<AuthSessionEnvelope>;
  refreshSession(refreshToken?: string): Promise<AuthSessionEnvelope>;
  logout(sessionId?: string): Promise<LogoutEnvelope>;
  logoutAll(): Promise<LogoutEnvelope>;
  getMe(): Promise<MeEnvelope>;
  startLinkIdentifier(input: StartLinkIdentifierInput): Promise<OtpIssuedEnvelope>;
  verifyLinkIdentifier(
    input: VerifyLinkIdentifierInput,
  ): Promise<{ success: true; data: { user: AuthUser } }>;
  setPassword(input: SetPasswordInput): Promise<{ success: true; data: { user: AuthUser } }>;
  getProfileOptions(): Promise<ProfileLookupsEnvelope>;
  getMyProfile(): Promise<ApplicantProfileEnvelope>;
  upsertMyProfile(input: UpsertApplicantProfileInput): Promise<ApplicantProfileEnvelope>;
  listMySeaServices(): Promise<SeaServiceListEnvelope>;
  createMySeaService(input: CreateSeaServiceInput): Promise<SeaServiceSingleEnvelope>;
  updateMySeaService(
    seaServiceId: string,
    input: UpdateSeaServiceInput,
  ): Promise<SeaServiceSingleEnvelope>;
  deleteMySeaService(seaServiceId: string): Promise<DeleteSeaServiceEnvelope>;
  getMyProfileSummary(): Promise<ProfileSummaryEnvelope>;
  getProfileSummaryPdfUrl(): string;
}

/**
 * Typed native fetch client backed by OpenAPI-generated types from @maritime/api.
 */
export function createApiClient(options: CreateApiClientOptions): ApiClient {
  const normalizedBaseUrl = options.baseUrl.replace(/\/+$/, '');
  const fetchFn = options.fetchImpl ?? globalThis.fetch;

  async function requestJson<TResponse>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    body?: unknown,
  ): Promise<TResponse> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    const accessToken = options.getAccessToken?.();
    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }

    const deviceId = options.getDeviceId?.();
    if (deviceId) {
      headers['x-device-id'] = deviceId;
    }

    if (method !== 'GET') {
      const csrfToken = options.getCsrfToken?.();
      if (csrfToken) {
        headers['x-csrf-token'] = csrfToken;
      }
      if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
      }
    }

    const response = await fetchFn(`${normalizedBaseUrl}${path}`, {
      method,
      headers,
      credentials: 'include',
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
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
      return requestJson<HealthEnvelope>('GET', '/v1/health');
    },
    getCsrfToken() {
      return requestJson<CsrfEnvelope>('GET', '/v1/auth/csrf');
    },
    startRegistration(input) {
      return requestJson<OtpIssuedEnvelope>('POST', '/v1/auth/register/start', input);
    },
    verifyRegistration(input) {
      return requestJson<AuthSessionEnvelope>('POST', '/v1/auth/register/verify', input);
    },
    startLoginOtp(input) {
      return requestJson<OtpIssuedEnvelope>('POST', '/v1/auth/login/otp/start', input);
    },
    verifyLoginOtp(input) {
      return requestJson<AuthSessionEnvelope>('POST', '/v1/auth/login/otp/verify', input);
    },
    loginWithPassword(input) {
      return requestJson<AuthSessionEnvelope>('POST', '/v1/auth/login/password', input);
    },
    refreshSession(refreshToken) {
      return requestJson<AuthSessionEnvelope>(
        'POST',
        '/v1/auth/refresh',
        refreshToken ? { refreshToken } : {},
      );
    },
    logout(sessionId) {
      return requestJson<LogoutEnvelope>('POST', '/v1/auth/logout', sessionId ? { sessionId } : {});
    },
    logoutAll() {
      return requestJson<LogoutEnvelope>('POST', '/v1/auth/logout-all', {});
    },
    getMe() {
      return requestJson<MeEnvelope>('GET', '/v1/auth/me');
    },
    startLinkIdentifier(input) {
      return requestJson<OtpIssuedEnvelope>('POST', '/v1/auth/link/start', input);
    },
    verifyLinkIdentifier(input) {
      return requestJson<{ success: true; data: { user: AuthUser } }>(
        'POST',
        '/v1/auth/link/verify',
        input,
      );
    },
    setPassword(input) {
      return requestJson<{ success: true; data: { user: AuthUser } }>(
        'POST',
        '/v1/auth/password',
        input,
      );
    },
    getProfileOptions() {
      return requestJson<ProfileLookupsEnvelope>('GET', '/v1/lookups/profile-options');
    },
    getMyProfile() {
      return requestJson<ApplicantProfileEnvelope>('GET', '/v1/applicants/me/profile');
    },
    upsertMyProfile(input) {
      return requestJson<ApplicantProfileEnvelope>('PUT', '/v1/applicants/me/profile', input);
    },
    listMySeaServices() {
      return requestJson<SeaServiceListEnvelope>('GET', '/v1/applicants/me/sea-services');
    },
    createMySeaService(input) {
      return requestJson<SeaServiceSingleEnvelope>('POST', '/v1/applicants/me/sea-services', input);
    },
    updateMySeaService(seaServiceId, input) {
      return requestJson<SeaServiceSingleEnvelope>(
        'PATCH',
        `/v1/applicants/me/sea-services/${encodeURIComponent(seaServiceId)}`,
        input,
      );
    },
    deleteMySeaService(seaServiceId) {
      return requestJson<DeleteSeaServiceEnvelope>(
        'DELETE',
        `/v1/applicants/me/sea-services/${encodeURIComponent(seaServiceId)}`,
      );
    },
    getMyProfileSummary() {
      return requestJson<ProfileSummaryEnvelope>('GET', '/v1/applicants/me/summary');
    },
    getProfileSummaryPdfUrl() {
      return `${normalizedBaseUrl}/v1/applicants/me/summary/pdf`;
    },
  };
}
