# Phase 4 Technical Note — Companies and Verification

- **Phase:** 4 (Companies and verification)
- **Branch:** `feat/phase-4-companies-verification`
- **PRD References:** §6 (Recruiter & company features), §10 (Verification), §14 (Data model), §18 (Phase 4 test gate), OQ-06, OQ-07, ADR 0003

---

## 1. Approach

1. **Database Schema (`packages/db`):**
   - Extend Phase 3 `Company` model with relations to `CompanyMember` (`userId @unique`, `memberRole: COMPANY_ADMIN | RECRUITER`), `CompanyRegistrationDoc` (metadata + `storageKey`), and `RecruiterInvite` (`tokenHash` unique, `expiresAt`, `acceptedAt`).
   - Migration: `20261210150000_phase4_companies_verification`.
2. **Private Storage (`apps/api/src/storage`, ADR 0003):**
   - Implement `StorageModule` exporting `STORAGE_PROVIDER` (`LocalDiskStorageAdapter`, `S3CompatibleStorageAdapter`, plus `FakeStorageProvider` for tests) and `GET /v1/storage/signed` HMAC verification endpoint for local-disk signed URL downloads.
3. **Email Template (`packages/emails`):**
   - Add `recruiterInviteTemplate` (company name, role label, invite URL, expiry) behind existing `IEmailProvider` (`ResendEmailProvider` / dev/fake).
4. **Domain Matching, Onboarding, Invites & Guard (`apps/api/src/companies`):**
   - Extract website host & business email domain:
     - Free email providers (`gmail.com`, `yahoo.com`, `outlook.com`, etc.) set `requiresExtraProof = true` and stay `PENDING` for manual review.
     - Non-free email domains differing from website root domain fail with `400 DOMAIN_MISMATCH`.
     - All companies start `PENDING` (never auto-approved per OQ-06).
   - Creating a company promotes a `RECRUITER` user to `COMPANY_ADMIN` and creates their `CompanyMember` record inside a transaction.
   - Company admins can invite `RECRUITER` or `COMPANY_ADMIN` seats (`POST /v1/companies/me/invites`); accepting an invite rejects `APPLICANT` accounts and users already belonging to a company (`OQ-06`).
   - Reusable `VerifiedCompanyGuard` blocks recruiters without a company or whose company is not `VERIFIED` (`403 COMPANY_NOT_VERIFIED`).
5. **Admin Verification Queue (`apps/api/src/admin` & `apps/admin/src/app/verification`):**
   - Restricted to `VERIFICATION_OFFICER` and `SUPER_ADMIN` (`manage:admin:verification`).
   - Approve or reject (`APPROVE | REJECT`) requires mandatory `reason`, updates `Company`, and writes immutable `AuditLog` (`beforeData`, `afterData`, actor, IP).
6. **Web UI (`apps/web/src/app/company` & `apps/admin/src/app/verification`):**
   - Recruiter onboarding, registration doc upload, verification banner, recruiter invite form, and invite acceptance on `/company`.
   - Admin verification queue on `/verification` with doc download links and approve/reject reason controls.

---

## 2. Data Model Changes (`packages/db/prisma/schema.prisma`)

- Enum `CompanyMemberRole` (`COMPANY_ADMIN`, `RECRUITER`)
- Tables: `company_members`, `company_registration_docs`, `recruiter_invites`

---

## 3. Risks & Mitigations

- **Mime spoofing / oversized files:** Server decodes base64 upload, checks byte length `<= 10 MB`, and inspects magic bytes before writing to `STORAGE_PROVIDER`.
- **Cross-company access / privilege escalation:** `VerifiedCompanyGuard` resolves membership strictly from `request.user.userId`; only `COMPANY_ADMIN` can send invites; only `VERIFICATION_OFFICER` / `SUPER_ADMIN` can approve or reject.

---

## 4. Test Plan

1. `@maritime/validation` & `@maritime/emails`: Domain matching + doc upload DTO bounds tests, `recruiterInviteTemplate` rendering tests.
2. `@maritime/api` unit tests: `LocalDiskStorageAdapter` write + signed URL + tamper rejection + expiry, `S3CompatibleStorageAdapter` SigV4 presigned URL generation.
3. `@maritime/api` E2E & security tests (`test/phase4-companies.e2e-spec.ts`):
   - Company creation promotes `RECRUITER` -> `COMPANY_ADMIN`, checks domain match vs free-email `requiresExtraProof = true`, rejects `APPLICANT`.
   - Upload validation rejects unsupported MIME/magic bytes; signed doc URL returns file.
   - `VerifiedCompanyGuard` blocks `PENDING` and `REJECTED` companies (`403 COMPANY_NOT_VERIFIED`) and allows `VERIFIED` companies (`200`).
   - `SUPPORT_AGENT` & `FINANCE` blocked (`403`) from verification decision endpoint; `VERIFICATION_OFFICER` & `SUPER_ADMIN` succeed with mandatory reason and write audit log.
   - Recruiter invite accepted by recruiter email; `APPLICANT` rejected (`403`).
4. `@maritime/web` & `@maritime/admin`: copy/component unit tests + `next build`.
