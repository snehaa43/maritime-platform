# Maritime Recruitment Platform

Monorepo foundation for the Maritime Recruitment Platform (Phase 0).

## Repository Structure

```text
maritime-platform/
├─ apps/
│  ├─ web/            # Next.js App Router (applicant & recruiter portals)
│  ├─ admin/          # Next.js App Router (internal admin portal)
│  ├─ api/            # NestJS modular REST API + OpenAPI docs
│  └─ mobile/         # Flutter app placeholder (outside pnpm workspace)
├─ packages/
│  ├─ db/             # Prisma 7 schema, migrations, seed, Neon adapter client
│  ├─ contracts/      # OpenAPI-generated TS types & typed fetch client
│  ├─ validation/     # class-validator DTOs & startup env validation
│  ├─ ui/             # Shared UI package (awaiting design files + BoardUI MIT)
│  ├─ config/         # Shared tsconfig, ESLint, and Prettier presets
│  └─ emails/         # Email template structure (Resend integrated in Phase 1)
├─ infra/             # Deployment topology notes
├─ docs/
│  ├─ design/         # Supplied design files & references
│  └─ adr/            # Architecture Decision Records
└─ .github/workflows/ # CI pipeline
```

## Fresh-Clone Setup (One Command)

1. Copy `.env.example` files in `packages/db`, `apps/api`, `apps/web`, and `apps/admin` to `.env` and populate your Neon pooled & direct connection strings.
2. Run the single bootstrap command:

```bash
pnpm bootstrap
```

3. Deploy migrations & seed (once Neon env vars are set):

```bash
pnpm db:migrate:deploy && pnpm db:seed
```

4. Start all apps in development:

```bash
pnpm dev
```

## Verification Commands

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```
