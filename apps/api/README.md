# `@maritime/api`

Modular NestJS REST API for the Maritime Recruitment Platform (Phases 0–5).

See [docs/api.md](../../docs/api.md) for the complete OpenAPI-generated endpoint index across all modules (`Health`, `Auth`, `Admin Auth`, `Admin Accounts`, `Admin Portal`, `Lookups`, `Applicant Profile`, `Companies`, `Storage`, `Jobs`, `Recruiter Jobs`, `Applicant Applications`, `Recruiter Pipeline`).

## Core Endpoint Groups

### Health

- `GET /health` — Platform liveness + Neon PostgreSQL readiness check
- `GET /v1/health` — Versioned OpenAPI health endpoint
- `GET /docs` — Swagger UI (when `SWAGGER_ENABLED=true`)

### Public Auth (`/v1/auth/*`)

- `GET /v1/auth/csrf` — Issue double-submit CSRF cookie + token (`mp_csrf`)
- `POST /v1/auth/register/start` — Validate consents/password/identifier and dispatch email or `+91` phone OTP
- `POST /v1/auth/register/verify` — Verify 6-digit OTP, create `APPLICANT` or `RECRUITER` account + consent records, and issue session
- `POST /v1/auth/login/otp/start` & `POST /v1/auth/login/otp/verify` — Passwordless OTP sign-in
- `POST /v1/auth/login/password` — Sign in with identifier + optional Argon2id password
- `POST /v1/auth/refresh` — Rotate refresh token (with token-family reuse detection)
- `POST /v1/auth/logout` & `POST /v1/auth/logout-all` — Single-device or everywhere sign-out
- `GET /v1/auth/me` — Authenticated user summary and active sessions
- `POST /v1/auth/link/start` & `POST /v1/auth/link/verify` — Link second email or phone via OTP (`409` on conflict, never auto-merged)
- `POST /v1/auth/password` — Set or update optional password (min 6 chars, 1 uppercase, 1 special char)

### Admin Auth & Accounts (`/v1/admin/*`, isolated cookies & 15-min idle timeout)

- `POST /v1/admin/auth/login/start` — Verify admin role + password and dispatch email OTP
- `POST /v1/admin/auth/login/verify-otp` — Verify email OTP and return TOTP setup URI or MFA challenge
- `POST /v1/admin/auth/login/verify-mfa` — Verify TOTP or single-use recovery code and issue admin session
- `POST /v1/admin/auth/refresh`, `POST /v1/admin/auth/logout`, `GET /v1/admin/auth/me`
- `POST /v1/admin/accounts/invites` & `POST /v1/admin/accounts/invites/accept` — Super Admin invite flow
- `POST /v1/admin/accounts/:userId/mfa/reset` — Super Admin MFA reset
- `POST /v1/admin/accounts/:userId/suspend`, `reactivate`, `force-signout`

## Environment Variables

See [apps/api/.env.example](./.env.example).

### Local Development Dummy OTP Mode (without Resend / Message Central)

When `NODE_ENV=development`, `DEV_AUTH_DUMMY_MODE=true`, and external provider credentials are not yet populated, `ProvidersModule` falls back to `DevDummyEmailProvider` and `DevDummySmsProvider` using `DEV_DUMMY_OTP_CODE` (default `123456`). Startup validation refuses `DEV_AUTH_DUMMY_MODE=true` if `NODE_ENV=production`. Full details and seeded dummy user credentials are documented in [docs/runbooks/dev-dummy-auth.md](../../docs/runbooks/dev-dummy-auth.md).

## Scripts & Tests

```bash
pnpm --filter @maritime/api dev
pnpm --filter @maritime/api build
pnpm --filter @maritime/api test              # Unit tests
pnpm --filter @maritime/api test:e2e          # Mocked-DB Supertest probes
pnpm --filter @maritime/api test:integration  # Real Neon DB + Redis integration tests (with FakeEmailProvider & FakeSmsProvider)
pnpm --filter @maritime/api openapi:export
```
