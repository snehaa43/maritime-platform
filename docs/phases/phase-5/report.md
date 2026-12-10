# Phase 5 Report — Jobs and Applications

- **Phase:** 5 (Jobs and applications)
- **Branch:** `feat/phase-5-jobs-applications`
- **Status:** Schema, offline SQL migration, `JobsModule`, `ApplicationsModule`, `ProfilesService` applied-jobs integration, `@maritime/validation` Phase 5 DTOs & stage mapping, OpenAPI contracts, `apps/web` Phase 5 pages, unit + E2E flow tests, and full monorepo builds complete; live Neon `db:migrate:deploy` and live-DB integration run blocked by external Neon connectivity (`P1001` / `ENOTFOUND`).

---

## 1. What Was Built

- **Database Schema & Migration (`packages/db`):**
  - Added `JobStatus` (`OPEN`, `PAUSED`, `CLOSED`), `RecruiterApplicationStage` (`NEW`, `VIEWED`, `SHORTLISTED`, `INTERVIEW`, `OFFERED`, `HIRED`, `REJECTED`), and `ApplicantApplicationStatus` (`SENT`, `VIEWED`, `SHORTLISTED`, `HIRED`, `REJECTED`, `WITHDRAWN`).
  - Added `Job` (`jobs`, including indexed `location` column per [ADR 0004](../../adr/0004-job-location-and-status-mapping.md)), `Application` (`applications`, unique `(jobId, applicantUserId)`), and `ApplicationStatusHistory` (`application_status_history`) in [packages/db/prisma/schema.prisma](../../../packages/db/prisma/schema.prisma).
  - Generated offline Prisma migration SQL [20261210160000_phase5_jobs_applications/migration.sql](../../../packages/db/prisma/migrations/20261210160000_phase5_jobs_applications/migration.sql).
- **Shared Validation & Status Mapping (`packages/validation`):**
  - Added `CreateJobDto`, `UpdateJobDto`, `ChangeJobStatusDto`, `JobSearchQueryDto`, `CreateApplicationDto`, `UpdateApplicationStageDto`, `RecruiterApplicationsQueryDto`, `mapRecruiterStageToApplicantStatus`, and `normalizeStringList` in [job-dtos.ts](../../../packages/validation/src/job-dtos.ts) with unit tests ([job-dtos.spec.ts](../../../packages/validation/src/job-dtos.spec.ts)).
- **Jobs & Applications API (`apps/api`):**
  - Implemented `JobsModule` (`PublicJobsController` at `GET /v1/jobs` and `GET /v1/jobs/:jobId`; `RecruiterJobsController` at `/v1/recruiter/jobs*` protected by `VerifiedCompanyGuard`).
  - Public search returns only `OPEN` jobs from `VERIFIED` companies and supports filtering by `rankId`, `vesselTypeId`, `minSalaryPaise`, `maxSalaryPaise`, `joinFrom`, `joinTo`, `maxDurationMonths`, `location`, and `search` with indexed pagination.
  - Implemented `ApplicationsModule`:
    - `ApplicantApplicationsController` (`@Roles(UserRole.APPLICANT)`, `@RequirePermissions({ action: 'read', resource: 'applicant:portal' })`): `POST /v1/jobs/:jobId/apply`, `GET /v1/applicants/me/applications`, `POST /v1/applicants/me/applications/:applicationId/withdraw`.
    - `RecruiterApplicationsController` (`@UseGuards(VerifiedCompanyGuard)`): `GET /v1/recruiter/jobs/:jobId/applications`, `GET /v1/recruiter/applications/:applicationId` (auto-transitions `NEW -> VIEWED` and records `viewedAt`), `PATCH /v1/recruiter/applications/:applicationId/stage` (updates internal notes/tags, maps stage -> applicant status, appends `ApplicationStatusHistory`).
  - Updated `ProfilesService.getMyProfileSummary` to query real `Application` records for `whereTheyApplied`.
- **OpenAPI & Contracts (`packages/contracts`):**
  - Regenerated [apps/api/openapi.json](../../../apps/api/openapi.json) and [packages/contracts/src/generated/openapi.ts](../../../packages/contracts/src/generated/openapi.ts) and added Phase 5 methods/types in [packages/contracts/src/client.ts](../../../packages/contracts/src/client.ts).
- **Web Portal Pages (`apps/web`):**
  - Implemented `/jobs`, `/jobs/[jobId]` (one-tap apply + document label selection), `/applications` (status tracker, viewed status & timestamp, timeline, withdraw), `/recruiter/jobs` (verified-company check, create/edit/pause/reopen/close), and `/recruiter/jobs/[jobId]/applications` (pipeline review, notes, tags, stage update).
  - Externalized English copy in [apps/web/src/copy/jobs.ts](../../../apps/web/src/copy/jobs.ts) and helpers in [apps/web/src/lib/jobs-helpers.ts](../../../apps/web/src/lib/jobs-helpers.ts), unit-tested in [apps/web/test/jobs-helpers.spec.ts](../../../apps/web/test/jobs-helpers.spec.ts).

---

## 2. New Dependencies

Zero new external dependencies added in Phase 5.

---

## 3. Changes to Earlier Phases

- Updated `apps/api/src/profiles/profiles.service.ts` (`getMyProfileSummary`) to populate `whereTheyApplied` from Phase 5 `Application` rows (using optional chaining so existing Phase 2 mocked tests remain unaffected).
- Updated `apps/api/src/app-bootstrap.ts` and `apps/api/src/openapi/openapi-document.ts` to register `JobsModule` & `ApplicationsModule`.
- Added Phase 5 navigation links to `ApplicantHeader`, `CompanyWorkspace`, and `LoginAndSessionPanel`.

---

## 4. Tests & Verification Output

- **`pnpm format:check`**: Passed
- **`pnpm lint`** (9 workspace packages): Passed
- **`pnpm typecheck`** (9 workspace packages): Passed
- **`pnpm exec turbo run test --force --output-logs=new-only`** (14 Turbo tasks): Passed — **32 suites, 69 tests passed, 0 failed, 0 skipped**:
  - `@maritime/contracts`: 1 suite, 3 passed
  - `@maritime/emails`: 3 suites, 4 passed
  - `@maritime/validation`: 6 suites, 24 passed (`job-dtos.spec.ts` + earlier)
  - `@maritime/ui`: 1 suite, 1 passed
  - `@maritime/db`: 1 suite, 1 passed
  - `@maritime/admin`: 3 suites, 5 passed
  - `@maritime/web`: 7 suites, 13 passed (`jobs-helpers.spec.ts` + earlier)
  - `@maritime/api`: 10 suites, 18 passed
- **`pnpm --filter @maritime/api test:e2e`**: Passed — **5 suites, 10 tests passed, 0 failed, 0 skipped** (`phase5-jobs-applications.e2e-spec.ts` + `phase4` + `phase3` + `phase2` + `health`).
- **`pnpm build`**: Passed — **8/8 buildable packages** (`apps/api`, `apps/web` 13 routes, `apps/admin` 9 routes, plus shared packages).

---

## 5. Known Issues / External Blockers

- `pnpm --filter @maritime/db migrate:status` fails with `P1001: Can't reach database server at ep-green-hall-beg2t2te.c-9.us-east-2.aws.neon.tech:5432` because external DNS/network connectivity is unavailable in this environment. Real-DB migration apply, seeding, live integration tests (`test/phase5-jobs-applications.integration-spec.ts`), and live browser verification remain pending database connectivity.
