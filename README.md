# Maritime Recruitment Platform

Monorepo for the Maritime Recruitment Platform (Phases 0–5 working prototype: Foundation, Auth & Accounts, Applicant Profiles & PDF Summary, Admin Portal Foundation, Company Onboarding & Verification, and Jobs & Applications).

See [Implementation Status](./docs/implementation-status.md) for the exact implemented matrix, test evidence, open questions, and deferred Phases 6–11 items.

## Stack

- **Monorepo:** `pnpm` 10.x + `Turborepo`
- **Web Portals:** Next.js 16 (App Router, React 19, Tailwind CSS v4) in `apps/web` and `apps/admin`
- **Backend API:** NestJS 11 REST API under `/v1/*` with OpenAPI 3 / Swagger
- **Database:** PostgreSQL on Neon with Prisma 7 (`@prisma/adapter-pg`), Redis for OTP throttling/lockouts
- **Validation & Contracts:** `class-validator` DTOs (`@maritime/validation`) and generated OpenAPI TS client (`@maritime/contracts`)

## Repository Structure

```text
maritime-platform/
├─ apps/
│  ├─ web/            # Next.js App Router (applicant & recruiter portals)
│  ├─ admin/          # Separate Next.js App Router (internal admin portal)
│  ├─ api/            # NestJS modular REST API + OpenAPI docs
│  └─ mobile/         # Flutter app placeholder (outside pnpm workspace)
├─ packages/
│  ├─ db/             # Prisma 7 schema, migrations, seed, Neon adapter client
│  ├─ contracts/      # OpenAPI-generated TS types & typed fetch client
│  ├─ validation/     # class-validator DTOs, stage mapping, startup env validation
│  ├─ ui/             # Shared UI primitives (React Aria + maritime tokens)
│  ├─ config/         # Shared tsconfig, ESLint, and Prettier presets
│  └─ emails/         # Versioned email templates (OTP, admin invite, recruiter invite)
├─ infra/             # Deployment topology notes
├─ docs/
│  ├─ adr/            # Architecture Decision Records (0001–0004)
│  ├─ decisions/      # Open questions & confirmed rules
│  ├─ design/         # Supplied design references
│  ├─ phases/         # Phase technical notes & completion reports
│  ├─ architecture.md # System overview, module boundaries & Mermaid ERD
│  ├─ api.md          # OpenAPI usage & grouped endpoint index
│  ├─ runbook.md      # Local setup, seeding, troubleshooting & deploy notes
│  └─ implementation-status.md
└─ .github/workflows/ # CI pipeline
```

## One-Command Local Setup

1. Copy `.env.example` into `.env` inside `packages/db`, `apps/api`, `apps/web`, and `apps/admin`, and populate your Neon (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`) and local Redis settings (see [docs/runbook.md](./docs/runbook.md)).
2. Run the bootstrap command:

```bash
pnpm bootstrap
```

3. Apply database migrations & seed RBAC, maritime lookups, optional Super Admin, and dev dummy users:

```bash
pnpm db:migrate:deploy && pnpm db:seed
```

For local OTP testing (`123456`) without Resend / Message Central credentials, see [docs/runbooks/dev-dummy-auth.md](./docs/runbooks/dev-dummy-auth.md).

4. Start API (`:3001`), Web (`:3000`), and Admin (`:3002`):

```bash
pnpm dev
```

## Verification & OpenAPI Commands

```bash
pnpm contracts:generate           # Export apps/api/openapi.json & regenerate @maritime/contracts
pnpm format:check                 # Prettier check
pnpm lint                         # ESLint across 9 workspace packages
pnpm typecheck                    # Strict TypeScript check across all packages
pnpm test                         # Unit tests across all packages
pnpm --filter @maritime/api test:e2e
pnpm build                        # Production builds across API, Web, Admin, & libs
```
