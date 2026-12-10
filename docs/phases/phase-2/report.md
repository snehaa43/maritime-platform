# Phase 2 Report — Applicant Profile

- **Phase:** 2 (Applicant profile)
- **Branch:** `feat/phase-2-applicant-profile`
- **Status:** Code, schema, migration SQL, OpenAPI contracts, unit/validation/E2E tests, and builds complete; live Neon migration (`db:migrate:deploy`), seed (`db:seed`), and live-DB integration test (`test:integration`) blocked by external Neon connectivity (`P1001` / `ENOTFOUND`).

---

## 1. What Was Built

- **Database Schema & Migration (`packages/db`):**
  - Added lookup models `Department`, `Rank`, and `VesselType`, plus `ApplicantProfile`, `ApplicantProfileVesselType`, and `SeaService` in [packages/db/prisma/schema.prisma](../../../packages/db/prisma/schema.prisma).
  - Generated Prisma migration DDL cleanly offline via `prisma migrate diff` into [20261210130000_phase2_applicant_profile/migration.sql](../../../packages/db/prisma/migrations/20261210130000_phase2_applicant_profile/migration.sql).
  - Added starter maritime taxonomy seed (`5` departments, `23` ranks, `11` vessel types) in [packages/db/src/seed-lookups.ts](../../../packages/db/src/seed-lookups.ts), invoked by [packages/db/prisma/seed.ts](../../../packages/db/prisma/seed.ts).
- **Shared Validation (`packages/validation`):**
  - Added `UpsertApplicantProfileDto`, `CreateSeaServiceDto`, `UpdateSeaServiceDto`, `formatInrFromPaise`, and unit suite [profile-dtos.spec.ts](../../../packages/validation/src/profile-dtos.spec.ts) enforcing INR paise integer storage (`OQ-03`), seafarer vs student mode conditional fields, and E.164/ISO date validation.
- **Modular NestJS API (`apps/api`):**
  - Added `LookupsModule` (`GET /v1/lookups/profile-options`) returning DB-backed active departments, ranks, and vessel types.
  - Added `ProfilesModule` (`GET/PUT /v1/applicants/me/profile`, `GET/POST /v1/applicants/me/sea-services`, `PATCH/DELETE /v1/applicants/me/sea-services/:seaServiceId`, `GET /v1/applicants/me/summary`, `GET /v1/applicants/me/summary/pdf`).
  - Built zero-dependency PDF 1.4 generator `ProfilePdfService` ([profile-pdf.service.ts](../../../apps/api/src/profiles/profile-pdf.service.ts)) with unit test coverage ([profile-pdf.service.spec.ts](../../../apps/api/src/profiles/profile-pdf.service.spec.ts)).
  - Enforced owner-only IDOR protection, `APPLICANT` RBAC role checks, active lookup validation, and `toDate >= fromDate` validation.
- **OpenAPI & Contracts (`packages/contracts`):**
  - Regenerated [apps/api/openapi.json](../../../apps/api/openapi.json) and [packages/contracts/src/generated/openapi.ts](../../../packages/contracts/src/generated/openapi.ts); added typed Phase 2 client methods in [packages/contracts/src/client.ts](../../../packages/contracts/src/client.ts).
- **Shared UI & Web Portal (`packages/ui`, `apps/web`):**
  - Added `SelectField`, `TextAreaField`, `Badge`, `Card`, `PortalHeader`, and date/number `TextField` support in `@maritime/ui`.
  - Built `/profile` (Seafarer & Cadet/Student Mode + Sea Service CRUD) and `/profile/summary` (who they are, what they do, sea service history, empty applications placeholder for Phase 5, Export PDF + Print) in `apps/web` with copy externalized in [apps/web/src/copy/profile.ts](../../../apps/web/src/copy/profile.ts).

---

## 2. New Dependencies

None. PDF export uses a pure TypeScript PDF 1.4 generator (`ProfilePdfService`).

---

## 3. Changes to Earlier Phases

- Updated `apps/api/src/app-bootstrap.ts` (`API_FEATURE_MODULES`) and `apps/api/src/openapi/openapi-document.ts` to register `LookupsModule` and `ProfilesModule`.
- Extended `packages/ui/src/components/text-field.tsx` (`type` prop accepts `'date' | 'number'`).
- Added applicant profile shortcut links (`/profile`, `/profile/summary`) in `apps/web/src/components/auth/login-and-session-panel.tsx` and `apps/web/src/copy/auth.ts`.

---

## 4. Tests & Verification Output

- **`pnpm format:check`**: Passed
- **`pnpm lint`** (9 packages): Passed
- **`pnpm typecheck`** (9 packages): Passed
- **`pnpm test`** (14 Turbo tasks): Passed
  - `@maritime/validation`: 3 suites, 14 passed (`profile-dtos.spec.ts` + existing)
  - `@maritime/db`: 1 suite, 1 passed
  - `@maritime/contracts`: 1 suite, 3 passed
  - `@maritime/emails`: 2 suites, 3 passed
  - `@maritime/ui`: 1 suite, 1 passed
  - `@maritime/admin`: 2 suites, 3 passed
  - `@maritime/web`: 5 suites, 9 passed (`profile-helpers.spec.ts` + existing)
  - `@maritime/api`: 9 suites, 16 passed (`profile-pdf.service.spec.ts` + existing)
- **`pnpm --filter @maritime/api test:e2e`**: Passed (2 suites, 6 passed — `phase2-profile.e2e-spec.ts` + `health.e2e-spec.ts`)
- **`pnpm build`** (8 packages including `apps/web` `/profile` & `/profile/summary` and `apps/admin`): Passed
- **`pnpm --filter @maritime/db migrate:status`** (live Neon check): Failed — `Error: P1001: Can't reach database server at ep-green-hall-beg2t2te.c-9.us-east-2.aws.neon.tech:5432`
- **`pnpm --filter @maritime/api test:integration`**: Not run against live DB while Neon host is unreachable (`ENOTFOUND`).

---

## 5. Known Issues & Pending Manual Verification

- Live PostgreSQL migration (`pnpm db:migrate:deploy`), taxonomy seeding (`pnpm db:seed`), real-DB `phase2-profile.integration-spec.ts`, and interactive Chrome smoke check of `/profile` and `/profile/summary` depend on Neon DB connectivity returning (`OQ-02`).
