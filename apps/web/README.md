# `@maritime/web`

Next.js (App Router) web application for the applicant and recruiter portals (Phase 1 Auth & Accounts: `/`, `/register`, `/verify-otp`, `/login`).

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
