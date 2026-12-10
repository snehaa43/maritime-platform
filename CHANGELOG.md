# Changelog

All notable changes to this project follow [Conventional Commits](https://www.conventionalcommits.org/).

## [Unreleased]

### Phase 5 – Jobs and Applications

- `feat(jobs)`: add `JobStatus`, `RecruiterApplicationStage`, `ApplicantApplicationStatus`, `Job` (with indexed `location` field per [ADR 0004](./docs/adr/0004-job-location-and-status-mapping.md)), `Application`, and `ApplicationStatusHistory` + migration `20261210160000_phase5_jobs_applications`.
- `feat(jobs)`: add `JobsModule` (paginated verified-job search `/v1/jobs*` and `VerifiedCompanyGuard`-protected recruiter job CRUD + pause/close lifecycle `/v1/recruiter/jobs*`) and `ApplicationsModule` (one-tap apply, applicant tracker with viewed status & withdrawal, auto `NEW -> VIEWED` recruiter inspection, stage/notes/tags pipeline, and `ProfilesService` applied-jobs integration).
- `feat(jobs)`: add Phase 5 validation DTOs & stage mapping helper in `@maritime/validation`, updated OpenAPI/@maritime/contracts, `apps/web` `/jobs`, `/jobs/[jobId]`, `/applications`, `/recruiter/jobs`, `/recruiter/jobs/[jobId]/applications`, and final Phase 0–5 documentation suite.

### Phase 4 – Companies and Verification

- `feat(company)`: add `CompanyMember`, `CompanyMemberRole`, `CompanyRegistrationDoc`, `RecruiterInvite`, and extended `Company` verification columns + migration `20261210150000_phase4_companies_verification`.
- `feat(storage)`: add `StorageModule` (`StorageProvider` interface, `LocalDiskStorageAdapter` with HMAC signed download URLs, `S3CompatibleStorageAdapter` SigV4 presigner, and `FakeStorageProvider`) ([ADR 0003](./docs/adr/0003-storage-provider-interface.md)).
- `feat(company)`: add `CompaniesModule` (onboarding, corporate-domain match / free-email flagging, magic-byte validated document uploads, email recruiter invitations, `VerifiedCompanyGuard`) + `AdminModule` verification queue endpoints (`/v1/admin/verification/companies*`).
- `feat(company)`: add `recruiter-invite` template in `@maritime/emails`, Phase 4 DTOs/env schemas in `@maritime/validation`, updated `@maritime/contracts`, `apps/web` `/company` workspace, and `apps/admin` `/verification` queue.

### Phase 3 – Admin Portal Foundation

- `feat(admin)`: add `Company` & `CompanyVerificationStatus` Prisma schema + migration `20261210140000_phase3_admin_portal_companies`.
- `feat(admin)`: add `AdminModule` (`/v1/admin/audit-logs`, `/v1/admin/users*`, `/v1/admin/companies*`) enforcing admin MFA cookies, DB policy RBAC, and audit logging on every read.
- `feat(admin)`: add `apps/admin` portal UI (`/login` 3-step MFA, overview `/`, `/users`, `/users/[userId]`, `/companies`, `/companies/[companyId]`, `/audit-logs`) backed by `@maritime/contracts` and `@maritime/ui`.

### Phase 2 – Applicant Profile

- `feat(profile)`: add DB-backed `Department`, `Rank`, and `VesselType` lookup tables with starter maritime taxonomy seed (`seedLookups`).
- `feat(profile)`: add `ApplicantProfile`, `ApplicantProfileVesselType`, and `SeaService` Prisma models + migration `20261210130000_phase2_applicant_profile`.
- `feat(profile)`: add `LookupsModule`, owner-only `ProfilesModule`, pure-TS PDF 1.4 export (`ProfilePdfService`), DTO validation in `@maritime/validation`, and regenerated `@maritime/contracts`.
- `feat(profile)`: add `@maritime/ui` form/card/badge/header components and `apps/web` `/profile` & `/profile/summary` pages.

### Phase 1 – Auth and Accounts

- `feat(auth)`: implement 7-role RBAC schema, Email OTP (Resend interface), Phone OTP (Message Central VerifyNow interface), rotating JWT sessions with reuse detection, admin TOTP MFA + isolated cookies, append-only `AuditLog`, `@maritime/ui` auth shell, `apps/web` auth screens, local dev dummy auth mode, and Phase 0/1 baseline audit.

### Phase 0 – Foundation

- `chore`: initialize `maritime-platform` pnpm + Turborepo monorepo (`apps/web`, `apps/admin`, `apps/api`, `apps/mobile`), Prisma 7 + Neon split, NestJS `/health` & OpenAPI pipeline, shared config/validation/contracts packages, and GitHub Actions CI.
