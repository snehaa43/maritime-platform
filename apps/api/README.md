# `@maritime/api`

Modular NestJS REST API for the Maritime Recruitment Platform.

## Phase 0 Endpoints

- `GET /health` — Platform liveness + Neon PostgreSQL readiness check
- `GET /v1/health` — Versioned OpenAPI health endpoint
- `GET /docs` — Swagger UI (when `SWAGGER_ENABLED=true`)

## Scripts

```bash
pnpm --filter @maritime/api dev
pnpm --filter @maritime/api build
pnpm --filter @maritime/api test
pnpm --filter @maritime/api openapi:export
```
