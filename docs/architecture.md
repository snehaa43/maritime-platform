# Architecture Overview (Phases 0–5 Prototype)

## 1. System Topology

The repository is a **pnpm + Turborepo** monorepo hosting three deployable applications and six shared packages (`apps/mobile` remains an untouched Flutter placeholder excluded from `pnpm-workspace.yaml`):

- **`apps/web` (Next.js 16 App Router):** Public applicant & recruiter portal (auth, onboarding, applicant profile/sea-service/PDF summary, company onboarding/invites, job search, one-tap apply, application tracker, recruiter job management & applicant pipeline).
- **`apps/admin` (Next.js 16 App Router):** Separate internal admin portal (3-step MFA login, overview, users directory, companies directory, verification queue, immutable audit log viewer).
- **`apps/api` (NestJS 11 REST API):** Single backend mounted under `/v1/*` (plus unversioned `/health` & Swagger `/docs`) exporting OpenAPI (`apps/api/openapi.json`).
- **Shared Packages:** `@maritime/db` (Prisma 7 + Neon PostgreSQL), `@maritime/contracts` (OpenAPI TS client/types), `@maritime/validation` (`class-validator` DTOs + startup env checks), `@maritime/ui` (React Aria + Tailwind v4 components), `@maritime/emails` (HTML/text email templates), `@maritime/config` (ESLint, Prettier, TypeScript strict presets).

## 2. API Module Boundaries (`apps/api/src`)

Global guards in `AppModule` enforce authentication (`JwtAuthGuard` unless marked `@Public()`) and database-backed role + policy permissions (`RbacGuard` reading `@Roles()` & `@RequirePermissions()`):

| Module               | Prefix / Surface                                                                               | Access Boundary                                                                 |
| -------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `HealthModule`       | `/health`, `/v1/health`                                                                        | Public probe checking API & DB liveness                                         |
| `AuthModule`         | `/v1/auth/*`                                                                                   | Public signup/login OTP & password, rotating refresh sessions, ID linking       |
| `AdminAuthModule`    | `/v1/admin/auth/*`, `/v1/admin/accounts/*`                                                     | Isolated admin cookies (`mp_admin_access`), mandatory TOTP MFA, 15m idle limit  |
| `AdminModule`        | `/v1/admin/audit-logs`, `/v1/admin/users*`, `/v1/admin/companies*`, `/v1/admin/verification/*` | `@AdminRoute()`, active MFA check, DB policy RBAC, mandatory audit writes       |
| `LookupsModule`      | `/v1/lookups/profile-options`                                                                  | Public read of DB-seeded active departments, ranks, and vessel types            |
| `ProfilesModule`     | `/v1/applicants/me/*`                                                                          | `@Roles(APPLICANT)`, owner-only IDOR checks, zero-dep PDF 1.4 export            |
| `StorageModule`      | `/v1/storage/signed`                                                                           | `STORAGE_PROVIDER` interface (local disk HMAC signed URL / S3 SigV4 / fake)     |
| `CompaniesModule`    | `/v1/companies*`                                                                               | Recruiter/Company Admin onboarding, domain checks, doc uploads, invites         |
| `JobsModule`         | `/v1/jobs*`, `/v1/recruiter/jobs*`                                                             | Public open verified search; recruiter mutations require `VerifiedCompanyGuard` |
| `ApplicationsModule` | `/v1/jobs/:id/apply`, `/v1/applicants/me/applications*`, `/v1/recruiter/*`                     | Role-isolated applicant tracker/withdraw vs company-scoped recruiter pipeline   |

## 3. Authentication & Admin Isolation

- **Public vs. Admin Cookies:** Public tokens (`aud: 'public'`) use `mp_access` / `mp_refresh`; admin tokens (`aud: 'admin'`, `isAdminSession: true`) use `mp_admin_access` / `mp_admin_refresh`. `JwtAuthGuard` rejects public cookies on `@AdminRoute()` and rejects admin cookies on public routes.
- **Session Security:** Access tokens live 15 minutes; refresh tokens rotate per refresh with SHA-256 hashed persistence in `sessions` and `familyId` reuse detection. Admin sessions additionally enforce a 15-minute idle timeout (`lastActivityAt`) and optional `ADMIN_IP_ALLOWLIST`.
- **RBAC:** `Role`, `Permission`, and `RolePermission` are stored in PostgreSQL and seeded idempotently via `packages/db/src/seed-rbac.ts`.
- **CSRF:** Mutating cookie-authenticated requests verify the `x-csrf-token` header against HMAC-signed `mp_csrf` cookies.

## 4. Data Model (Implemented Tables Only — Phases 0–5)

```mermaid
erDiagram
  Role ||--o{ User : assigns
  Role ||--o{ RolePermission : grants
  Permission ||--o{ RolePermission : defines
  User ||--o{ AuthOtp : receives
  User ||--o{ Session : holds
  User ||--o{ ConsentRecord : accepts
  User ||--o{ AdminMfaRecoveryCode : owns
  User ||--o{ AuditLog : performs
  User ||--o| ApplicantProfile : owns
  Department ||--o{ Rank : contains
  Department ||--o{ ApplicantProfile : selects
  Rank ||--o{ ApplicantProfile : selects
  Rank ||--o{ SeaService : records
  Rank ||--o{ Job : requires
  VesselType ||--o{ ApplicantProfileVesselType : maps
  ApplicantProfile ||--o{ ApplicantProfileVesselType : prefers
  ApplicantProfile ||--o{ SeaService : logs
  VesselType ||--o{ SeaService : sails_on
  VesselType ||--o{ Job : specifies
  Company ||--o{ CompanyMember : employs
  User ||--o| CompanyMember : belongs_to
  Company ||--o{ CompanyRegistrationDoc : uploads
  Company ||--o{ RecruiterInvite : issues
  Company ||--o{ Job : posts
  Job ||--o{ Application : receives
  User ||--o{ Application : submits
  Application ||--o{ ApplicationStatusHistory : tracks
```
