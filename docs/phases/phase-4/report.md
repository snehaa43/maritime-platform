# Phase 4 Report — Companies and Verification

- **Phase:** 4 (Companies and verification)
- **Branch:** `feat/phase-4-companies-verification`
- **Status:** Schema, offline SQL migration, `StorageModule`, `CompaniesModule`, `VerifiedCompanyGuard`, admin verification queue API/UI, recruiter company onboarding UI, OpenAPI contracts, E2E + unit tests, and full monorepo builds complete; live Neon `db:migrate:deploy` and live-DB integration run blocked by external Neon connectivity (`P1001` / `ENOTFOUND`).

---

## 1. What Was Built

- **Database Schema & Migration (`packages/db`):**
  - Added `CompanyMemberRole` (`COMPANY_ADMIN`, `RECRUITER`) and extended `Company` (`requiresExtraProof`, `submittedByUserId`, `verifiedByUserId`, `verifiedAt`, `rejectionReason`, normalized `websiteDomain`).
  - Added `CompanyMember` (`company_members`, unique `userId` constraint enforcing one company per recruiter account), `CompanyRegistrationDoc` (`company_registration_docs`), and `RecruiterInvite` (`recruiter_invites`) in [packages/db/prisma/schema.prisma](../../../packages/db/prisma/schema.prisma).
  - Generated offline Prisma migration SQL [20261210150000_phase4_companies_verification/migration.sql](../../../packages/db/prisma/migrations/20261210150000_phase4_companies_verification/migration.sql).
- **Storage Provider Interface (`apps/api/src/storage`, [ADR 0003](../../adr/0003-storage-provider-interface.md)):**
  - Defined `StorageProvider` interface (`STORAGE_PROVIDER`) with 3 adapters:
    - `LocalDiskStorageAdapter`: stores objects under `.storage/` and signs short-lived HMAC tokens downloaded via `GET /v1/storage/signed`.
    - `S3CompatibleStorageAdapter`: implements AWS SigV4 `PUT`/`GET` presigned URLs using Node `node:crypto` + `fetch` (no AWS SDK dependency).
    - `FakeStorageProvider`: in-memory object store for automated unit & E2E tests.
  - Unit-tested in [storage-adapters.spec.ts](../../../apps/api/src/storage/storage-adapters.spec.ts).
- **Email Template & Validation (`packages/emails`, `packages/validation`):**
  - Added `recruiter-invite` email template (`renderRecruiterInviteEmail`) in [packages/emails/src/templates/recruiter-invite.ts](../../../packages/emails/src/templates/recruiter-invite.ts) with tests ([recruiter-invite.spec.ts](../../../packages/emails/src/templates/recruiter-invite.spec.ts)).
  - Added `CreateCompanyDto`, `UploadCompanyDocumentDto`, `InviteRecruiterDto`, `AcceptRecruiterInviteDto`, `VerifyCompanyDecisionDto`, and storage env vars (`STORAGE_DRIVER`, `STORAGE_SIGNING_SECRET`, S3 vars) in [company-dtos.ts](../../../packages/validation/src/company-dtos.ts) and [env-schemas.ts](../../../packages/validation/src/env-schemas.ts) with unit tests ([company-dtos.spec.ts](../../../apps/api/../../packages/validation/src/company-dtos.spec.ts)).
- **Companies & Verification API (`apps/api`):**
  - Implemented `CompaniesModule` (`POST /v1/companies`, `GET /v1/companies/me`, `POST /v1/companies/me/documents`, `POST /v1/companies/me/resubmit`, `POST /v1/companies/me/invites`, `POST /v1/companies/invites/accept`, `GET /v1/companies/me/verified-status`).
  - Domain matching (`extractHostname` vs corporate domain): free domains set `requiresExtraProof = true`; corporate domain mismatches return `400 DOMAIN_MISMATCH`. No auto-approval (`PENDING` always).
  - Document upload enforces allow-listed MIME (`application/pdf`, `image/jpeg`, `image/png`), `10 MB` cap, and magic-byte inspection.
  - Exported reusable `VerifiedCompanyGuard` (`apps/api/src/companies/guards/verified-company.guard.ts`) attached to `GET /v1/companies/me/verified-status` and ready for Phase 5 job posting & Phase 6 candidate search.
  - Added `GET /v1/admin/verification/companies` and `POST /v1/admin/verification/companies/:companyId/decision` in `AdminModule`, restricted by `VERIFICATION_OFFICER` / `SUPER_ADMIN` (`manage:admin:verification`), requiring a decision reason and writing immutable audit log entries.
- **OpenAPI & Contracts (`packages/contracts`):**
  - Regenerated [apps/api/openapi.json](../../../apps/api/openapi.json) and [packages/contracts/src/generated/openapi.ts](../../../packages/contracts/src/generated/openapi.ts) and extended [packages/contracts/src/client.ts](../../../packages/contracts/src/client.ts).
- **Web & Admin Portals (`apps/web`, `apps/admin`):**
  - Added `/company` workspace (`apps/web/src/app/company/page.tsx`, [company-workspace.tsx](../../../apps/web/src/components/company/company-workspace.tsx)) for company onboarding, PDF/JPEG/PNG registration doc uploads, signed download URLs, recruiter invites, invite acceptance, and status banners, with copy in [apps/web/src/copy/company.ts](../../../apps/web/src/copy/company.ts) tested by [company-copy.spec.ts](../../../apps/web/test/company-copy.spec.ts).
  - Added `/verification` queue (`apps/admin/src/app/verification/page.tsx`, [verification-queue.tsx](../../../apps/admin/src/components/verification-queue.tsx)) with mandatory-reason approve/reject workflow and signed document preview links.

---

## 2. New Dependencies

Zero new external dependencies added (SigV4 S3 presigning uses Node built-in `node:crypto` + global `fetch`).

---

## 3. Changes to Earlier Phases

- Updated `apps/api/src/app-bootstrap.ts` and `apps/api/src/openapi/openapi-document.ts` to register `StorageModule`, `CompaniesModule`, and `Companies` / `Storage` tags.
- Updated `apps/api/src/admin/admin.controller.ts` & `admin.service.ts` to add verification queue endpoints.
- Added `/company` link in `apps/web/src/components/auth/login-and-session-panel.tsx` and `/verification` nav link in `apps/admin/src/components/admin-shell.tsx`.

---

## 4. Tests & Verification Output

- **`pnpm format:check`**: Passed
- **`pnpm lint`** (9 packages): Passed
- **`pnpm typecheck`** (9 packages): Passed
- **`pnpm exec turbo run test --force --output-logs=new-only`** (14 Turbo tasks): Passed
  - `@maritime/contracts`: 1 suite, 3 passed
  - `@maritime/emails`: 3 suites, 4 passed
  - `@maritime/validation`: 5 suites, 19 passed
  - `@maritime/ui`: 1 suite, 1 passed
  - `@maritime/db`: 1 suite, 1 passed
  - `@maritime/admin`: 3 suites, 5 passed
  - `@maritime/web`: 6 suites, 10 passed
  - `@maritime/api`: 10 suites, 18 passed
- **`pnpm --filter @maritime/api test:e2e`**: Passed (4 suites, 9 passed — `phase4-companies.e2e-spec.ts` verifies `VerifiedCompanyGuard` blocks unverified company `403`, domain mismatch `400`, free-email proof flagging, magic-byte validation, Verification Officer approve/reject with audit log, Finance/Support denied `403`, applicant invite refusal `403`, and post-verification access `200`).
- **`pnpm build`** (8 packages including `apps/web` `/company` and `apps/admin` `/verification`): Passed

---

## 5. Known Issues / External Blockers

- Live Neon PostgreSQL migration apply (`pnpm db:migrate:deploy`), seed execution, and live-DB integration test remain blocked by `P1001` / `ENOTFOUND ep-green-hall-beg2t2te.c-9.us-east-2.aws.neon.tech` until external DNS/network connectivity is available.
- Live browser click-through against running local servers was not run cleanly without DB connectivity and will be verified as part of the Phase 5 final deliverable check.
