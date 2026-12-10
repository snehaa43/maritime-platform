# Phase 3 Technical Note — Admin Portal Foundation

- **Phase:** 3 (Admin portal foundation)
- **Branch:** `feat/phase-3-admin-portal`
- **PRD References:** §7 (Admin portal & strict security), §12 (One backend, `/v1/admin/*` module isolation), §14 (Data model), §18 (Phase 3 test gate), OQ-05

---

## 1. Approach

1. **Reuse Phase 1 Admin Security (`AdminAuthModule` + Guards):**
   - `JwtAuthGuard` already isolates admin cookies (`mp_admin_access` / `mp_admin_refresh`), verifies `aud === 'admin'`, checks `ADMIN_ALLOWED_IPS`, enforces `roleRef.isAdminRole && totpEnabledAt`, and enforces the 15-minute idle session timeout.
   - `RbacGuard` enforces DB-backed policy permissions (`Role`, `Permission`, `RolePermission`) across `SUPER_ADMIN`, `VERIFICATION_OFFICER`, `SUPPORT_AGENT`, and `FINANCE` (read-only).
2. **Schema & Migration (`packages/db`):**
   - Add minimal indexed `Company` model (`companies`) and `CompanyVerificationStatus` enum (`PENDING`, `VERIFIED`, `REJECTED`) so Phase 3's company list/detail endpoints query real indexed Postgres data without waiting for Phase 4 onboarding mutations.
   - Generate offline SQL migration `20261210140000_phase3_admin_portal_companies`.
3. **Admin API Module (`apps/api/src/admin`):**
   - Add `AdminModule` under `/v1/admin/*` decorated with `@AdminRoute()`, `@Roles(...)`, and `@RequirePermissions(...)`:
     - `GET /v1/admin/audit-logs` (`SUPER_ADMIN`, `SUPPORT_AGENT`; `read:admin:audit`) — server-side pagination + filters (`actorUserId`, `action`, `resource`, `targetId`, `from`, `to`). Strictly read-only (no `POST`/`PATCH`/`DELETE` routes on audit logs).
     - `GET /v1/admin/users` & `GET /v1/admin/users/:userId` (`SUPER_ADMIN`, `SUPPORT_AGENT`, `VERIFICATION_OFFICER`; `read:admin:dashboard`) — indexed paginated list, search, role/status filters, detail view (including Phase 2 applicant profile summary per `OQ-05`).
     - `GET /v1/admin/companies` & `GET /v1/admin/companies/:companyId` (`SUPER_ADMIN`, `VERIFICATION_OFFICER`, `SUPPORT_AGENT`, `FINANCE`; `read:admin:dashboard`) — indexed paginated list, search, status filter, detail view.
   - Every list and detail read logs an immutable entry via `AuditService`.
   - Zero suspend/delete/anonymize/force-signout or "log in as user" UI/endpoints added in this phase.
4. **Validation, OpenAPI & Contracts (`packages/validation`, `packages/contracts`):**
   - Add pagination & query filter DTOs (`AdminAuditLogQueryDto`, `AdminUserQueryDto`, `AdminCompanyQueryDto`) in `@maritime/validation`.
   - Export updated `apps/api/openapi.json` and regenerate `@maritime/contracts` with admin auth + admin viewer methods.
5. **Admin Portal Frontend (`apps/admin`):**
   - Configure Tailwind v4 + `@maritime/ui/styles.css` matching `@maritime/web` tokens.
   - Implement `/login` (3-step admin sign-in: Email+Password → Email OTP → TOTP MFA + recovery code), `/` (portal overview), `/users`, `/users/[userId]`, `/companies`, `/companies/[companyId]`, and `/audit-logs`, with all copy in `apps/admin/src/copy/admin.ts`.

---

## 2. Data Model Changes (`packages/db/prisma/schema.prisma`)

- Enum `CompanyVerificationStatus`: `PENDING`, `VERIFIED`, `REJECTED`
- Table `companies`: `id`, `legal_name`, `registration_number`, `website`, `business_email`, `verification_status`, `requires_extra_proof`, `verified_at`, `rejection_reason`, `created_at`, `updated_at`
- Indexes: `(verification_status, created_at)`, `(legal_name)`, `(business_email)`

---

## 3. Risks & Mitigations

- **Public vs Admin cookie crossover:** Admin cookies (`mp_admin_access`) are validated with `aud = 'admin'` and `isAdminSession = true`, preventing use on public routes and vice versa.
- **Role escalation / Finance reading user PII or audit logs:** Enforce explicit `@Roles(...)` alongside `@RequirePermissions(...)` so `FINANCE` and non-admin roles (`APPLICANT`, `RECRUITER`) receive `403`.
- **MFA bypass:** Any admin account without `totpEnabledAt` or attempting to skip step 3 receives `403 ADMIN_MFA_REQUIRED` from `JwtAuthGuard`.

---

## 4. Test Plan

1. `@maritime/validation`: Unit tests for `AdminAuditLogQueryDto`, `AdminUserQueryDto`, and `AdminCompanyQueryDto` bounds (`page`, `limit <= 100`, date filters).
2. `@maritime/api` E2E & Authorization (`test/phase3-admin.e2e-spec.ts`):
   - Reject unauthenticated (`401`), `APPLICANT` / `RECRUITER` (`403`), admin session without active TOTP MFA (`403 ADMIN_MFA_REQUIRED`), and public cookie presented on `/v1/admin/*` (`401`).
   - Enforce per-role RBAC: `FINANCE` denied `/v1/admin/users` and `/v1/admin/audit-logs` (`403`), `VERIFICATION_OFFICER` denied `/v1/admin/audit-logs` (`403`), `SUPPORT_AGENT` and `SUPER_ADMIN` allowed, `FINANCE` allowed `/v1/admin/companies`.
   - Prove `PATCH`/`DELETE` `/v1/admin/audit-logs/:id` do not exist (`404`).
   - Verify every admin list/detail call invokes `AuditService.log(...)`.
3. `@maritime/admin`: Jest tests (`admin-copy.spec.ts`, `env.spec.ts`, `home.spec.ts`) + `next build`.
