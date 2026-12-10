# Phase 2 Technical Note — Applicant Profile

- **Phase:** 2 (Applicant profile)
- **Branch:** `feat/phase-2-applicant-profile`
- **PRD References:** §5 (Applicant features), §14 (Data model), §15–§17 (Security & Engineering standards), §18 (Phase 2 test gate), OQ-03 & OQ-04

---

## 1. Approach

1. **Database-backed lookups (`packages/db`):** Add `Department`, `Rank`, and `VesselType` tables with an idempotent taxonomy seed (`seedLookups`), replacing any static role/rank/vessel strings.
2. **Owner-only Applicant Profile & Sea Service (`apps/api`):**
   - `LookupsModule` exposes `GET /v1/lookups/profile-options` (`@Public()`) returning active departments, ranks, and vessel types.
   - `ProfilesModule` exposes `/v1/applicants/me/*` guarded by global `JwtAuthGuard`, `RbacGuard` (`@Roles(UserRole.APPLICANT)`, `@RequirePermissions({ action: 'read', resource: 'applicant:portal' })`), and strict server-side `userId` scoping from `@CurrentUser()`.
   - Student mode (`isStudent = true`) uses a simplified profile requiring `instituteName`, `courseName`, and `expectedGraduationDate`, while experienced seafarers require `departmentId` and `rankId`.
   - Monetary expectations follow OQ-03 (`INR` only, integer paise `expectedSalaryPaise` with `MONTHLY` period).
   - Contact details (`contactEmail`, `contactPhone`, plus account identifiers) are stored unmasked for verified-recruiter visibility in later phases.
   - Profile Summary (`GET /v1/applicants/me/summary` & `GET /v1/applicants/me/summary/pdf`) aggregates profile identity, role/rank, sea service history, and an empty `applications: []` array (populated in Phase 5), plus a server-generated PDF 1.4 export (`ProfilePdfService`, zero external PDF binaries/deps).
3. **Validation & Contracts:** Add `class-validator` DTOs in `@maritime/validation`, export OpenAPI in `apps/api/openapi.json`, and regenerate typed methods in `@maritime/contracts`.
4. **Shared UI & Web App (`packages/ui`, `apps/web`):** Add themed `@maritime/ui` primitives (`SelectField`, `TextAreaField`, `Badge`, `Card`) and build `/profile` and `/profile/summary` routes with resource-file copy (`apps/web/src/copy/profile.ts`).

---

## 2. Data Model Changes (`packages/db/prisma/schema.prisma`)

- New lookup models:
  - `departments` (`id`, `code` unique, `name`, `sort_order`, `is_active`)
  - `ranks` (`id`, `code` unique, `name`, `department_id`, `is_cadet_or_student`, `sort_order`, `is_active`)
  - `vessel_types` (`id`, `code` unique, `name`, `category`, `sort_order`, `is_active`)
- New applicant domain models:
  - `applicant_profiles` (1:1 `user_id` unique -> `users`, personal details, unmasked contact details, `department_id`, `rank_id`, `availability_date`, `expected_salary_paise`, `expected_salary_currency` default `'INR'`, `expected_salary_period` default `'MONTHLY'`, `nationality`, `languages`, `is_student`, `institute_name`, `course_name`, `expected_graduation_date`)
  - `applicant_profile_vessel_types` (composite PK `(profile_id, vessel_type_id)`)
  - `sea_services` (`profile_id`, `vessel_name`, `vessel_type_id`, `rank_id`, `company_name`, `from_date`, `to_date`)
- Migration: `20261210130000_phase2_applicant_profile` (reversible `DROP TABLE` order for all new tables).

---

## 3. Risks & Mitigations

- **IDOR on sea-service mutations:** Every `PATCH`/`DELETE` verifies `seaService.profile.userId === currentUser.userId` (returning `403 FORBIDDEN` when owned by another applicant) and never accepts `userId` or `profileId` from client input.
- **Invalid lookup IDs or student/seafarer mode mismatch:** Service validates foreign-key references against active lookup rows in Postgres and enforces conditional required fields in both DTO validation and service logic.
- **Neon offline blocker (`OQ-02`):** Schema, migration SQL, and unit/e2e/component tests will execute offline; live `prisma migrate deploy` and real-DB integration tests require restored Neon connectivity.

---

## 4. Test Plan

1. `@maritime/validation`: Unit tests validating seafarer mode, student mode conditional fields, INR integer paise bounds, and `SeaService` date ordering (`toDate >= fromDate`).
2. `@maritime/api` unit tests: `ProfilePdfService` valid PDF 1.4 structure (`%PDF-1.4`, text content, `%%EOF`) and `ProfilesService` business rules (active lookup verification, mode switching, summary empty `applications: []`).
3. `@maritime/api` E2E/authorization tests (`test/phase2-profile.e2e-spec.ts`): Full Supertest pipeline with mocked Prisma verifying CRUD, PDF endpoint, validation errors (`400`), non-applicant rejection (`403 RECRUITER` / `SUPER_ADMIN`), unauthenticated (`401`), and cross-user IDOR rejection (`403` when Applicant B attempts to edit/delete Applicant A's `SeaService`).
4. `@maritime/web` & `@maritime/ui` unit/component tests: `PROFILE_COPY` resource checks and helper formatting (`INR` paise ↔ rupees display).
5. Real Neon DB integration (`test:integration` & `db:migrate:deploy` + `db:seed`) once Neon host is reachable.
