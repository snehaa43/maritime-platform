# Phase 3 Report — Admin Portal Foundation

- **Phase:** 3 (Admin portal foundation)
- **Branch:** `feat/phase-3-admin-portal`
- **Status:** Code, schema, migration SQL, OpenAPI contracts, RBAC & MFA isolation E2E tests, admin unit tests, and full monorepo builds complete; live Neon migration (`db:migrate:deploy`) and live-DB integration run blocked by external Neon connectivity (`P1001` / `ENOTFOUND`).

---

## 1. What Was Built

- **Database Schema & Migration (`packages/db`):**
  - Added `CompanyVerificationStatus` (`PENDING`, `VERIFIED`, `REJECTED`) and `Company` (`companies`) model with indexed `(verificationStatus, createdAt)`, `legalName`, and `businessEmail` columns in [packages/db/prisma/schema.prisma](../../../packages/db/prisma/schema.prisma).
  - Generated offline Prisma migration SQL [20261210140000_phase3_admin_portal_companies/migration.sql](../../../packages/db/prisma/migrations/20261210140000_phase3_admin_portal_companies/migration.sql).
- **Shared Validation (`packages/validation`):**
  - Added `AdminAuditLogQueryDto`, `AdminUserQueryDto`, and `AdminCompanyQueryDto` extending `PaginationQueryDto` in [admin-dtos.ts](../../../packages/validation/src/admin-dtos.ts) with unit tests ([admin-dtos.spec.ts](../../../packages/validation/src/admin-dtos.spec.ts)).
- **Modular Admin API (`apps/api/src/admin`):**
  - Added `AdminModule` (`@AdminRoute()`, `/v1/admin/*`) enforcing admin-only cookies (`mp_admin_access`), mandatory active TOTP MFA, 15-minute idle timeout, and server-side RBAC:
    - `GET /v1/admin/audit-logs` (`SUPER_ADMIN`, `SUPPORT_AGENT`; `read:admin:audit`) — read-only search/filter/pagination; zero edit/delete endpoints exist.
    - `GET /v1/admin/users` & `GET /v1/admin/users/:userId` (`SUPER_ADMIN`, `SUPPORT_AGENT`, `VERIFICATION_OFFICER`; `read:admin:dashboard`) — server-paginated list and detail including Phase 2 applicant profile summary (`OQ-05`).
    - `GET /v1/admin/companies` & `GET /v1/admin/companies/:companyId` (`SUPER_ADMIN`, `VERIFICATION_OFFICER`, `SUPPORT_AGENT`, `FINANCE`; `read:admin:dashboard`) — server-paginated list and detail.
  - Every list and detail query records an immutable audit event through `AuditService`.
- **OpenAPI & Contracts (`packages/contracts`):**
  - Regenerated [apps/api/openapi.json](../../../apps/api/openapi.json) and [packages/contracts/src/generated/openapi.ts](../../../packages/contracts/src/generated/openapi.ts) and added typed admin auth & directory methods to [packages/contracts/src/client.ts](../../../packages/contracts/src/client.ts).
- **Admin Portal Frontend (`apps/admin`):**
  - Configured Tailwind v4 + `@maritime/ui/styles.css` in `apps/admin` using workspace-cached dependencies.
  - Implemented `/login` (3-step Password → Email OTP → TOTP MFA + recovery codes), `/`, `/users`, `/users/[userId]`, `/companies`, `/companies/[companyId]`, and `/audit-logs` with copy externalized in [apps/admin/src/copy/admin.ts](../../../apps/admin/src/copy/admin.ts). No public signup or "log in as user" controls exist.

---

## 2. New Dependencies

Linked workspace-cached `@tailwindcss/postcss`, `postcss`, `tailwindcss`, `tailwindcss-react-aria-components`, and `react-aria-components` in `apps/admin/package.json` (already installed in `pnpm-lock.yaml` via `apps/web`). Zero new external dependencies introduced.

---

## 3. Changes to Earlier Phases

- Updated `apps/api/src/app-bootstrap.ts` and `apps/api/src/openapi/openapi-document.ts` to register `AdminModule` and `Admin Portal` OpenAPI tag.
- Replaced the Phase 0 placeholder `apps/admin/src/app/page.tsx` and adjusted [apps/admin/test/home.spec.ts](../../../apps/admin/test/home.spec.ts) to test the Phase 3 overview client component.

---

## 4. Tests & Verification Output

- **`pnpm format:check`**: Passed
- **`pnpm lint`** (9 packages): Passed
- **`pnpm typecheck`** (9 packages): Passed
- **`pnpm test`** (14 Turbo tasks): Passed
  - `@maritime/validation`: 4 suites, 16 passed (`admin-dtos.spec.ts` + existing)
  - `@maritime/admin`: 3 suites, 5 passed (`admin-copy.spec.ts`, `home.spec.ts`, `env.spec.ts`)
  - `@maritime/api`: 9 suites, 16 passed
  - `@maritime/web`: 5 suites, 9 passed
  - `@maritime/contracts`: 1 suite, 3 passed
  - `@maritime/db`: 1 suite, 1 passed
  - `@maritime/emails`: 2 suites, 3 passed
  - `@maritime/ui`: 1 suite, 1 passed
- **`pnpm --filter @maritime/api test:e2e`**: Passed (3 suites, 8 passed — `phase3-admin.e2e-spec.ts` + `phase2-profile.e2e-spec.ts` + `health.e2e-spec.ts`)
- **`pnpm build`** (8 packages including all 7 routes in `apps/admin`): Passed

---

## 5. Known Issues & Pending Manual Verification

- Live PostgreSQL migration (`20261210140000_phase3_admin_portal_companies`) and end-to-end live DB/browser verification of `apps/admin` depend on restored Neon connectivity (`OQ-02`).
