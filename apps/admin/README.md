# `@maritime/admin`

Architecturally separate Next.js (App Router) internal admin portal implementing:

- `/login`: 3-step admin authentication (Password -> Email OTP -> TOTP MFA / recovery code) with isolated admin cookies and 15-minute idle session timeout.
- `/`: Admin overview with quick links to verification, users, companies, and audit logs.
- `/verification`: Company verification queue with signed registration document links and mandatory-reason approve/reject actions.
- `/users`, `/users/[userId]`: Paginated user directory and detail view.
- `/companies`, `/companies/[companyId]`: Paginated company directory and detail view.
- `/audit-logs`: Immutable, append-only audit log viewer with filters and server-side pagination.

## Scripts

```bash
pnpm --filter @maritime/admin dev
pnpm --filter @maritime/admin build
pnpm --filter @maritime/admin lint
pnpm --filter @maritime/admin typecheck
pnpm --filter @maritime/admin test
```
