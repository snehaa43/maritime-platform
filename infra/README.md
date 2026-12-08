# Infrastructure (`infra/`)

Deployment and environment topology reference for the Maritime Recruitment Platform:

- `apps/web` — Vercel project (applicant and recruiter web portal)
- `apps/admin` — Separate Vercel project on its own subdomain (internal admin portal)
- `apps/api` — Render web service (single modular NestJS REST API)
- `packages/db` — Neon PostgreSQL (pooled runtime URL + direct unpooled URL for migrations)

Phase 0 uses GitHub Actions CI (`.github/workflows/ci.yml`) with a dedicated Neon test branch configured via repository secrets.
