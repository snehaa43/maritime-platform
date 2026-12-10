# `@maritime/db`

Centralized Prisma ORM schema, migration infrastructure, seed script, and Neon PostgreSQL client.

## Connection Split (Neon + Prisma 7)

- **`DATABASE_URL` (pooled, `-pooler` host):** Used at application runtime via `@prisma/adapter-neon`.
- **`DATABASE_URL_UNPOOLED` (direct host):** Used exclusively by Prisma CLI migrations (`prisma.config.ts`).

## Commands

```bash
pnpm --filter @maritime/db generate
pnpm --filter @maritime/db migrate
pnpm --filter @maritime/db migrate:deploy
pnpm --filter @maritime/db seed
```

To also seed the non-production demo seafarer and recruiter accounts, set `NODE_ENV=development` and `SEED_DEMO_USERS=true` in `packages/db/.env` before running `pnpm db:seed`. See [docs/runbooks/dev-dummy-auth.md](../../docs/runbooks/dev-dummy-auth.md) for the dummy account credentials and production safeguards.
