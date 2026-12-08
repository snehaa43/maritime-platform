# ADR 0002: Neon PostgreSQL Pooled vs Direct Connections with Prisma 7

- **Status:** Accepted
- **Date:** 2026-12-08

## Context

Neon provides connection pooling via PgBouncer (`-pooler` hostname) for runtime traffic, while Prisma Migrate DDL commands require a direct (unpooled) PostgreSQL connection. Prisma 7 decouples CLI connection strings from `schema.prisma` into `prisma.config.ts` and uses driver adapters (`@prisma/adapter-neon`) at runtime.

## Decision

1. Runtime `PrismaClient` in `@maritime/db` uses `@prisma/adapter-neon` with `DATABASE_URL` (pooled `-pooler` string).
2. Prisma CLI migrations (`prisma.config.ts`) use `DATABASE_URL_UNPOOLED` (direct connection string).
3. Frontend apps (`apps/web`, `apps/admin`) never receive or validate database connection strings.
4. CI verifies migrations and seed scripts against an isolated Neon test branch provided via GitHub repository secrets (`NEON_TEST_DATABASE_URL`, `NEON_TEST_DATABASE_URL_UNPOOLED`).
