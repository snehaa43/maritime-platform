# ADR 0001: Monorepo Structure & Modular NestJS API

- **Status:** Accepted
- **Date:** 2026-12-08

## Context

The platform ships two separate Next.js applications (`apps/web` and `apps/admin`), a future Flutter mobile client (`apps/mobile`), and shared TypeScript packages (`db`, `contracts`, `validation`, `ui`, `config`, `emails`).

## Decision

1. Use **pnpm workspaces** and **Turborepo** for all JavaScript/TypeScript apps and packages, while keeping `apps/mobile` (Flutter) outside `pnpm-workspace.yaml`.
2. Use **one modular NestJS API** (`apps/api`) as the single source of truth for REST endpoints and OpenAPI generation (`apps/api/openapi.json` -> `packages/contracts`).
3. Keep `apps/admin` architecturally separate from `apps/web` at the application and deployment boundary while sharing `@maritime/ui`, `@maritime/contracts`, and `@maritime/validation`.
4. Enforce `class-validator` + `class-transformer` for DTO and startup environment validation, `openapi-typescript` + native `fetch` for typed contracts, and `Jest` + `Supertest` for automated tests.
