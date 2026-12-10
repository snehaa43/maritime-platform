# `@maritime/web`

Next.js (App Router) web application for applicant and recruiter portals (Phases 1–5):

- Auth & sessions: `/`, `/register`, `/verify-otp`, `/login`
- Applicant workspace: `/profile`, `/profile/summary`, `/jobs`, `/jobs/[jobId]`, `/applications`
- Recruiter workspace: `/company`, `/recruiter/jobs`, `/recruiter/jobs/[jobId]/applications`

## Environment Variables

See [apps/web/.env.example](./.env.example).

Set `NEXT_PUBLIC_DEMO_AUTH_ENABLED=true` in local `apps/web/.env` to display one-click dummy signup/login fill helpers alongside the seeded accounts documented in [docs/runbooks/dev-dummy-auth.md](../../docs/runbooks/dev-dummy-auth.md).

## Scripts

```bash
pnpm --filter @maritime/web dev
pnpm --filter @maritime/web build
pnpm --filter @maritime/web lint
pnpm --filter @maritime/web typecheck
pnpm --filter @maritime/web test
```
