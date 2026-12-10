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

export type AdminLoginStartInput = components['schemas']['ApiAdminLoginStartDto'];
export type AdminLoginVerifyOtpInput = components['schemas']['ApiAdminLoginVerifyOtpDto'];
export type AdminTotpVerifyInput = components['schemas']['ApiAdminTotpVerifyDto'];
export type PaginationMeta = components['schemas']['PaginationMetaDto'];
export type AdminAuditLogItem = components['schemas']['AdminAuditLogItemDto'];
export type AdminAuditLogListEnvelope = components['schemas']['AdminAuditLogListEnvelopeDto'];
export type AdminUserListItem = components['schemas']['AdminUserListItemDto'];
export type AdminUserListEnvelope = components['schemas']['AdminUserListEnvelopeDto'];
export type AdminUserDetail = components['schemas']['AdminUserDetailDto'];
export type AdminUserDetailEnvelope = components['schemas']['AdminUserDetailEnvelopeDto'];
export type AdminCompanyItem = components['schemas']['AdminCompanyItemDto'];
export type AdminCompanyListEnvelope = components['schemas']['AdminCompanyListEnvelopeDto'];
export type AdminCompanyDetailEnvelope = components['schemas']['AdminCompanyDetailEnvelopeDto'];

export type CreateCompanyInput = components['schemas']['ApiCreateCompanyDto'];
export type UploadCompanyDocInput = components['schemas']['ApiUploadCompanyDocDto'];
export type InviteRecruiterInput = components['schemas']['ApiInviteRecruiterDto'];
export type AcceptRecruiterInviteInput = components['schemas']['ApiAcceptRecruiterInviteDto'];
export type VerifyCompanyDecisionInput = components['schemas']['ApiVerifyCompanyDecisionDto'];
export type CompanyView = components['schemas']['CompanyViewDto'];
export type MyCompanyEnvelope = components['schemas']['MyCompanyEnvelopeDto'];
export type CompanyDocumentView = components['schemas']['CompanyDocumentViewDto'];
export type CompanyDocumentEnvelope = components['schemas']['CompanyDocumentEnvelopeDto'];
export type RecruiterInviteCreatedEnvelope =
  components['schemas']['RecruiterInviteCreatedEnvelopeDto'];
export type VerifiedCompanyProbeEnvelope = components['schemas']['VerifiedCompanyProbeEnvelopeDto'];
export type AdminVerificationCompany = components['schemas']['AdminVerificationCompanyDto'];
export type AdminVerificationQueueEnvelope =
  components['schemas']['AdminVerificationQueueEnvelopeDto'];

export type PublicCompanyItem = components['schemas']['PublicCompanyItemDto'];
export type PublicCompanyListEnvelope = components['schemas']['PublicCompanyListEnvelopeDto'];

export type JobItem = components['schemas']['JobItemDto'];
export type JobListEnvelope = components['schemas']['JobListEnvelopeDto'];
export type JobDetailEnvelope = components['schemas']['JobDetailEnvelopeDto'];
export type CreateJobInput = components['schemas']['ApiCreateJobDto'];
export type UpdateJobInput = components['schemas']['ApiUpdateJobDto'];
export type ChangeJobStatusInput = components['schemas']['ApiChangeJobStatusDto'];

export type ApplicantApplicationItem = components['schemas']['ApplicantApplicationItemDto'];
export type ApplicantApplicationListEnvelope =
  components['schemas']['ApplicantApplicationListEnvelopeDto'];
export type ApplicantApplicationDetailEnvelope =
  components['schemas']['ApplicantApplicationDetailEnvelopeDto'];
export type CreateApplicationInput = components['schemas']['ApiCreateApplicationDto'];

export type RecruiterApplicationItem = components['schemas']['RecruiterApplicationItemDto'];
export type RecruiterApplicationListEnvelope =
  components['schemas']['RecruiterApplicationListEnvelopeDto'];
export type RecruiterApplicationDetailEnvelope =
  components['schemas']['RecruiterApplicationDetailEnvelopeDto'];
export type UpdateApplicationStageInput = components['schemas']['ApiUpdateApplicationStageDto'];

export interface JobSearchFilters {
  page?: number;
  limit?: number;
  departmentId?: string;
  rankId?: string;
  vesselTypeId?: string;
  vesselTypeIds?: string;
  minSalaryPaise?: number;
  maxSalaryPaise?: number;
  joinFrom?: string;
  joinTo?: string;
  maxDurationMonths?: number;
  location?: string;
  search?: string;
}

export interface RecruiterApplicationsFilters {
  page?: number;
  limit?: number;
  stage?: string;
}

export interface AdminLoginVerifyOtpEnvelope {
  success: true;
  data: {
    status: 'MFA_SETUP_REQUIRED' | 'MFA_REQUIRED';
    challengeToken: string;
    otpauthUri: string | null;
  };
}

export interface AdminMfaSessionEnvelope {
  success: true;
  data: {
    user: { id: string; email: string | null; role: AuthUser['role'] };
    tokens: {
      sessionId: string;
      accessToken: string;
      refreshToken: string;
      expiresAt: string;
    };
    recoveryCodes: string[] | null;
  };
}

export interface AdminMeEnvelope {
  success: true;
  data: {
    user: {
      id: string;
      email: string | null;
      role: AuthUser['role'];
      status: AuthUser['status'];
      totpEnabledAt: string | null;
    };
  };
}

export interface AdminAuditLogFilters {
  page?: number;
  limit?: number;
  search?: string;
  actorUserId?: string;
  action?: string;
  resource?: string;
  targetId?: string;
  from?: string;
  to?: string;
}

export interface AdminUserFilters {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: string;
}

export interface AdminCompanyFilters {
  page?: number;
  limit?: number;
  search?: string;
  verificationStatus?: string;
}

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
  onUnauthorized?: () => Promise<boolean>;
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
  adminStartLogin(input: AdminLoginStartInput): Promise<OtpIssuedEnvelope>;
  adminVerifyLoginOtp(input: AdminLoginVerifyOtpInput): Promise<AdminLoginVerifyOtpEnvelope>;
  adminVerifyMfa(input: AdminTotpVerifyInput): Promise<AdminMfaSessionEnvelope>;
  adminRefreshSession(refreshToken?: string): Promise<AdminMfaSessionEnvelope>;
  adminLogout(): Promise<{ success: true; data: { loggedOut: boolean } }>;
  adminGetMe(): Promise<AdminMeEnvelope>;
  adminListAuditLogs(filters?: AdminAuditLogFilters): Promise<AdminAuditLogListEnvelope>;
  adminListUsers(filters?: AdminUserFilters): Promise<AdminUserListEnvelope>;
  adminGetUserDetail(userId: string): Promise<AdminUserDetailEnvelope>;
  adminListCompanies(filters?: AdminCompanyFilters): Promise<AdminCompanyListEnvelope>;
  adminGetCompanyDetail(companyId: string): Promise<AdminCompanyDetailEnvelope>;
  createCompany(input: CreateCompanyInput): Promise<MyCompanyEnvelope>;
  getMyCompany(): Promise<MyCompanyEnvelope>;
  uploadCompanyDocument(input: UploadCompanyDocInput): Promise<CompanyDocumentEnvelope>;
  resubmitCompany(): Promise<MyCompanyEnvelope>;
  inviteRecruiter(input: InviteRecruiterInput): Promise<RecruiterInviteCreatedEnvelope>;
  acceptRecruiterInvite(input: AcceptRecruiterInviteInput): Promise<MyCompanyEnvelope>;
  getVerifiedCompanyStatus(): Promise<VerifiedCompanyProbeEnvelope>;
  listPublicCompanies(): Promise<PublicCompanyListEnvelope>;
  adminListVerificationQueue(status?: string): Promise<AdminVerificationQueueEnvelope>;
  adminDecideCompanyVerification(
    companyId: string,
    input: VerifyCompanyDecisionInput,
  ): Promise<AdminCompanyDetailEnvelope>;
  searchJobs(filters?: JobSearchFilters): Promise<JobListEnvelope>;
  getPublicJobDetail(jobId: string): Promise<JobDetailEnvelope>;
  createRecruiterJob(input: CreateJobInput): Promise<JobDetailEnvelope>;
  listRecruiterJobs(filters?: { page?: number; limit?: number }): Promise<JobListEnvelope>;
  getRecruiterJob(jobId: string): Promise<JobDetailEnvelope>;
  updateRecruiterJob(jobId: string, input: UpdateJobInput): Promise<JobDetailEnvelope>;
  changeRecruiterJobStatus(jobId: string, input: ChangeJobStatusInput): Promise<JobDetailEnvelope>;
  applyToJob(
    jobId: string,
    input: CreateApplicationInput,
  ): Promise<ApplicantApplicationDetailEnvelope>;
  listMyApplications(): Promise<ApplicantApplicationListEnvelope>;
  withdrawMyApplication(applicationId: string): Promise<ApplicantApplicationDetailEnvelope>;
  listCompanyJobApplications(
    jobId: string,
    filters?: RecruiterApplicationsFilters,
  ): Promise<RecruiterApplicationListEnvelope>;
  getCompanyApplicationDetail(applicationId: string): Promise<RecruiterApplicationDetailEnvelope>;
  updateCompanyApplicationStage(
    applicationId: string,
    input: UpdateApplicationStageInput,
  ): Promise<RecruiterApplicationDetailEnvelope>;
}

function buildQueryString(params?: Record<string, string | number | undefined>): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value));
    }
  }
  const encoded = searchParams.toString();
  return encoded ? `?${encoded}` : '';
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
    allowRefresh = true,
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

    if (
      response.status === 401 &&
      allowRefresh &&
      options.onUnauthorized &&
      !path.startsWith('/v1/auth/refresh') &&
      !path.startsWith('/v1/admin/auth/refresh')
    ) {
      const refreshed = await options.onUnauthorized();
      if (refreshed) {
        return requestJson<TResponse>(method, path, body, false);
      }
    }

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
    adminStartLogin(input) {
      return requestJson<OtpIssuedEnvelope>('POST', '/v1/admin/auth/login/start', input);
    },
    adminVerifyLoginOtp(input) {
      return requestJson<AdminLoginVerifyOtpEnvelope>(
        'POST',
        '/v1/admin/auth/login/verify-otp',
        input,
      );
    },
    adminVerifyMfa(input) {
      return requestJson<AdminMfaSessionEnvelope>('POST', '/v1/admin/auth/login/verify-mfa', input);
    },
    adminRefreshSession(refreshToken) {
      return requestJson<AdminMfaSessionEnvelope>(
        'POST',
        '/v1/admin/auth/refresh',
        refreshToken ? { refreshToken } : {},
      );
    },
    adminLogout() {
      return requestJson<{ success: true; data: { loggedOut: boolean } }>(
        'POST',
        '/v1/admin/auth/logout',
        {},
      );
    },
    adminGetMe() {
      return requestJson<AdminMeEnvelope>('GET', '/v1/admin/auth/me');
    },
    adminListAuditLogs(filters) {
      const qs = buildQueryString(
        filters as Record<string, string | number | undefined> | undefined,
      );
      return requestJson<AdminAuditLogListEnvelope>('GET', `/v1/admin/audit-logs${qs}`);
    },
    adminListUsers(filters) {
      const qs = buildQueryString(
        filters as Record<string, string | number | undefined> | undefined,
      );
      return requestJson<AdminUserListEnvelope>('GET', `/v1/admin/users${qs}`);
    },
    adminGetUserDetail(userId) {
      return requestJson<AdminUserDetailEnvelope>(
        'GET',
        `/v1/admin/users/${encodeURIComponent(userId)}`,
      );
    },
    adminListCompanies(filters) {
      const qs = buildQueryString(
        filters as Record<string, string | number | undefined> | undefined,
      );
      return requestJson<AdminCompanyListEnvelope>('GET', `/v1/admin/companies${qs}`);
    },
    adminGetCompanyDetail(companyId) {
      return requestJson<AdminCompanyDetailEnvelope>(
        'GET',
        `/v1/admin/companies/${encodeURIComponent(companyId)}`,
      );
    },
    createCompany(input) {
      return requestJson<MyCompanyEnvelope>('POST', '/v1/companies', input);
    },
    getMyCompany() {
      return requestJson<MyCompanyEnvelope>('GET', '/v1/companies/me');
    },
    uploadCompanyDocument(input) {
      return requestJson<CompanyDocumentEnvelope>('POST', '/v1/companies/me/documents', input);
    },
    resubmitCompany() {
      return requestJson<MyCompanyEnvelope>('POST', '/v1/companies/me/resubmit', {});
    },
    inviteRecruiter(input) {
      return requestJson<RecruiterInviteCreatedEnvelope>('POST', '/v1/companies/me/invites', input);
    },
    acceptRecruiterInvite(input) {
      return requestJson<MyCompanyEnvelope>('POST', '/v1/companies/invites/accept', input);
    },
    getVerifiedCompanyStatus() {
      return requestJson<VerifiedCompanyProbeEnvelope>('GET', '/v1/companies/me/verified-status');
    },
    listPublicCompanies() {
      return requestJson<PublicCompanyListEnvelope>('GET', '/v1/companies/public');
    },
    adminListVerificationQueue(status) {
      const qs = buildQueryString(status ? { status } : undefined);
      return requestJson<AdminVerificationQueueEnvelope>(
        'GET',
        `/v1/admin/verification/companies${qs}`,
      );
    },
    adminDecideCompanyVerification(companyId, input) {
      return requestJson<AdminCompanyDetailEnvelope>(
        'POST',
        `/v1/admin/verification/companies/${encodeURIComponent(companyId)}/decision`,
        input,
      );
    },
    searchJobs(filters) {
      const qs = buildQueryString(
        filters as Record<string, string | number | undefined> | undefined,
      );
      return requestJson<JobListEnvelope>('GET', `/v1/jobs${qs}`);
    },
    getPublicJobDetail(jobId) {
      return requestJson<JobDetailEnvelope>('GET', `/v1/jobs/${encodeURIComponent(jobId)}`);
    },
    createRecruiterJob(input) {
      return requestJson<JobDetailEnvelope>('POST', '/v1/recruiter/jobs', input);
    },
    listRecruiterJobs(filters) {
      const qs = buildQueryString(filters);
      return requestJson<JobListEnvelope>('GET', `/v1/recruiter/jobs${qs}`);
    },
    getRecruiterJob(jobId) {
      return requestJson<JobDetailEnvelope>(
        'GET',
        `/v1/recruiter/jobs/${encodeURIComponent(jobId)}`,
      );
    },
    updateRecruiterJob(jobId, input) {
      return requestJson<JobDetailEnvelope>(
        'PATCH',
        `/v1/recruiter/jobs/${encodeURIComponent(jobId)}`,
        input,
      );
    },
    changeRecruiterJobStatus(jobId, input) {
      return requestJson<JobDetailEnvelope>(
        'PATCH',
        `/v1/recruiter/jobs/${encodeURIComponent(jobId)}/status`,
        input,
      );
    },
    applyToJob(jobId, input) {
      return requestJson<ApplicantApplicationDetailEnvelope>(
        'POST',
        `/v1/jobs/${encodeURIComponent(jobId)}/apply`,
        input,
      );
    },
    listMyApplications() {
      return requestJson<ApplicantApplicationListEnvelope>('GET', '/v1/applicants/me/applications');
    },
    withdrawMyApplication(applicationId) {
      return requestJson<ApplicantApplicationDetailEnvelope>(
        'POST',
        `/v1/applicants/me/applications/${encodeURIComponent(applicationId)}/withdraw`,
        {},
      );
    },
    listCompanyJobApplications(jobId, filters) {
      const qs = buildQueryString(
        filters as Record<string, string | number | undefined> | undefined,
      );
      return requestJson<RecruiterApplicationListEnvelope>(
        'GET',
        `/v1/recruiter/jobs/${encodeURIComponent(jobId)}/applications${qs}`,
      );
    },
    getCompanyApplicationDetail(applicationId) {
      return requestJson<RecruiterApplicationDetailEnvelope>(
        'GET',
        `/v1/recruiter/applications/${encodeURIComponent(applicationId)}`,
      );
    },
    updateCompanyApplicationStage(applicationId, input) {
      return requestJson<RecruiterApplicationDetailEnvelope>(
        'PATCH',
        `/v1/recruiter/applications/${encodeURIComponent(applicationId)}/stage`,
        input,
      );
    },
  };
}
