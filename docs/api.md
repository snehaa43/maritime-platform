# REST API Reference (`apps/api`)

## 1. OpenAPI Contract Workflow

`apps/api` is the single contract source of truth. Run `pnpm contracts:generate` after any controller or DTO change to regenerate both [apps/api/openapi.json](../apps/api/openapi.json) and [packages/contracts/src/generated/openapi.ts](../packages/contracts/src/generated/openapi.ts).

Frontend apps (`apps/web` and `apps/admin`) consume typed requests through `createApiClient` in `@maritime/contracts`.

## 2. Authentication, Versioning & Envelopes

- **Prefix:** Every business route is URI-versioned under `/v1/*` (except `/health` and Swagger `/docs`).
- **Auth:** Send either an `Authorization: Bearer <token>` header or HTTP-only session cookies (`mp_access` for public portal, `mp_admin_access` for admin portal).
- **CSRF:** Fetch `GET /v1/auth/csrf` and echo its token in `x-csrf-token` on cookie-backed state mutations.
- **Device Binding:** Auth & session endpoints accept optional `x-device-id`.
- **Success Envelope:** `{ "success": true, "data": ..., "meta": { "timestamp": "...", "path": "...", "requestId": "..." } }`
- **Error Envelope:** `{ "success": false, "error": { "statusCode": 4xx|5xx, "code": "...", "message": "...", "details"?: ... }, "meta": { ... } }`

## 3. Endpoint Index (Generated from `apps/api/openapi.json`)

### Health & Lookups

| Method | Path                          | Summary                                                      |
| ------ | ----------------------------- | ------------------------------------------------------------ |
| GET    | `/health`                     | API and database health check                                |
| GET    | `/v1/health`                  | API and database health check                                |
| GET    | `/v1/lookups/profile-options` | List active database-backed departments, ranks, vessel types |

### Auth (`@Public` & Authenticated Account)

| Method | Path                        | Summary                                                |
| ------ | --------------------------- | ------------------------------------------------------ |
| GET    | `/v1/auth/csrf`             | Issue double-submit CSRF cookie and token              |
| POST   | `/v1/auth/register/start`   | Start registration via email or phone OTP              |
| POST   | `/v1/auth/register/verify`  | Verify registration OTP, create account, issue tokens  |
| POST   | `/v1/auth/login/otp/start`  | Start passwordless sign-in OTP                         |
| POST   | `/v1/auth/login/otp/verify` | Verify sign-in OTP and issue session                   |
| POST   | `/v1/auth/login/password`   | Sign in with identifier and optional password          |
| POST   | `/v1/auth/refresh`          | Rotate refresh token with reuse detection              |
| POST   | `/v1/auth/logout`           | Sign out current or specified device session           |
| POST   | `/v1/auth/logout-all`       | Revoke all sessions for current user                   |
| GET    | `/v1/auth/me`               | Get current user summary and active sessions           |
| POST   | `/v1/auth/link/start`       | Start OTP to link second email or phone                |
| POST   | `/v1/auth/link/verify`      | Verify OTP and link second identifier (`409` conflict) |
| POST   | `/v1/auth/password`         | Set or update optional account password                |

### Admin Auth, Accounts & Portal (`/v1/admin/*`)

| Method | Path                                                    | Summary                                             |
| ------ | ------------------------------------------------------- | --------------------------------------------------- |
| POST   | `/v1/admin/auth/login/start`                            | Step 1: verify admin email/password, dispatch OTP   |
| POST   | `/v1/admin/auth/login/verify-otp`                       | Step 2: verify OTP, begin/check TOTP MFA            |
| POST   | `/v1/admin/auth/login/verify-mfa`                       | Step 3: verify TOTP or recovery code, issue session |
| POST   | `/v1/admin/auth/refresh`                                | Rotate admin refresh token                          |
| POST   | `/v1/admin/auth/logout`                                 | Sign out admin session                              |
| GET    | `/v1/admin/auth/me`                                     | Get authenticated admin identity                    |
| POST   | `/v1/admin/accounts/invites`                            | Create & email admin invitation (Super Admin only)  |
| POST   | `/v1/admin/accounts/invites/accept`                     | Accept admin invite token & set password            |
| POST   | `/v1/admin/accounts/{userId}/mfa/reset`                 | Reset admin TOTP MFA (Super Admin only)             |
| POST   | `/v1/admin/accounts/{userId}/suspend`                   | Suspend user & revoke sessions                      |
| POST   | `/v1/admin/accounts/{userId}/reactivate`                | Reactivate suspended user                           |
| POST   | `/v1/admin/accounts/{userId}/force-signout`             | Force sign-out all sessions for user                |
| GET    | `/v1/admin/audit-logs`                                  | Search & paginate immutable audit logs              |
| GET    | `/v1/admin/users`                                       | Search, filter, and paginate users                  |
| GET    | `/v1/admin/users/{userId}`                              | View user detail + linked applicant profile summary |
| GET    | `/v1/admin/companies`                                   | Search, filter, and paginate registered companies   |
| GET    | `/v1/admin/companies/{companyId}`                       | View company details                                |
| GET    | `/v1/admin/verification/companies`                      | List verification queue with signed doc URLs        |
| POST   | `/v1/admin/verification/companies/{companyId}/decision` | Approve or reject company with audit-logged reason  |

### Applicant Profile & Applications (`/v1/applicants/me/*`)

| Method | Path                                                      | Summary                                                  |
| ------ | --------------------------------------------------------- | -------------------------------------------------------- |
| GET    | `/v1/applicants/me/profile`                               | Get owner applicant profile & unmasked contact details   |
| PUT    | `/v1/applicants/me/profile`                               | Create or update applicant profile (seafarer or student) |
| GET    | `/v1/applicants/me/sea-services`                          | List own sea service entries                             |
| POST   | `/v1/applicants/me/sea-services`                          | Add sea service entry                                    |
| PATCH  | `/v1/applicants/me/sea-services/{seaServiceId}`           | Update own sea service entry                             |
| DELETE | `/v1/applicants/me/sea-services/{seaServiceId}`           | Delete own sea service entry                             |
| GET    | `/v1/applicants/me/summary`                               | Get profile summary + applied jobs                       |
| GET    | `/v1/applicants/me/summary/pdf`                           | Download profile summary as PDF (`%PDF-1.4`)             |
| POST   | `/v1/jobs/{jobId}/apply`                                  | One-tap apply to an open verified job                    |
| GET    | `/v1/applicants/me/applications`                          | Track applications, viewed timestamps, & history         |
| POST   | `/v1/applicants/me/applications/{applicationId}/withdraw` | Withdraw an active job application                       |

### Companies, Storage & Public Jobs

| Method | Path                               | Summary                                                       |
| ------ | ---------------------------------- | ------------------------------------------------------------- |
| GET    | `/v1/storage/signed`               | Signed download URL for local development disk storage        |
| POST   | `/v1/companies`                    | Onboard company (`PENDING`, promotes creator `COMPANY_ADMIN`) |
| GET    | `/v1/companies/me`                 | Get caller company, docs, members, and invites                |
| POST   | `/v1/companies/me/documents`       | Upload PDF/JPEG/PNG registration doc (max 10 MB)              |
| POST   | `/v1/companies/me/resubmit`        | Resubmit rejected company to verification queue               |
| POST   | `/v1/companies/me/invites`         | Invite recruiter or company admin by email                    |
| POST   | `/v1/companies/invites/accept`     | Accept recruiter invitation token                             |
| GET    | `/v1/companies/me/verified-status` | Verified-company guard probe                                  |
| GET    | `/v1/companies/public`             | Public directory of verified companies & open vacancy counts  |
| GET    | `/v1/jobs`                         | Paginated search across open jobs from verified companies     |
| GET    | `/v1/jobs/{jobId}`                 | Open verified job posting detail                              |

### Recruiter Jobs & Applicant Pipeline (`/v1/recruiter/*` — `VerifiedCompanyGuard`)

| Method | Path                                               | Summary                                               |
| ------ | -------------------------------------------------- | ----------------------------------------------------- |
| POST   | `/v1/recruiter/jobs`                               | Create open job for verified company                  |
| GET    | `/v1/recruiter/jobs`                               | List owned company jobs                               |
| GET    | `/v1/recruiter/jobs/{jobId}`                       | Get owned company job detail                          |
| PATCH  | `/v1/recruiter/jobs/{jobId}`                       | Edit owned company job                                |
| PATCH  | `/v1/recruiter/jobs/{jobId}/status`                | Pause, close, or reopen owned job                     |
| GET    | `/v1/recruiter/jobs/{jobId}/applications`          | List paginated applications for owned job             |
| GET    | `/v1/recruiter/applications/{applicationId}`       | Inspect candidate detail (auto-marks `NEW -> VIEWED`) |
| PATCH  | `/v1/recruiter/applications/{applicationId}/stage` | Advance stage, save notes/tags, write status history  |
