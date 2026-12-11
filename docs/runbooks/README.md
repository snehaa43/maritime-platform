# Operational Runbooks (`docs/runbooks/`)

Phase 0 operational procedures for local setup, database migrations, and CI checks.

## Local Fresh-Clone Bootstrap

1. Copy `.env.example` to `.env` in `packages/db`, `apps/api`, `apps/web`, and `apps/admin`.
2. Populate `DATABASE_URL` (Neon pooled `-pooler` string) and `DATABASE_URL_UNPOOLED` (Neon direct string) in `packages/db/.env`, plus `DATABASE_URL` in `apps/api/.env`.
3. Run:
   ```bash
   pnpm bootstrap
   pnpm db:migrate:deploy
   pnpm db:seed
   pnpm dev
   ```

## Runbooks

- [Demo Auth & Seeded Account (OTP-Only)](./dev-dummy-auth.md) — Single OTP-only demo account (`marine@example.com`), `DEV_AUTH_DUMMY_MODE` OTP fallback (`123456`), web quick-fill controls, and switching to Resend / Message Central.

## CI Failure Troubleshooting

- **OpenAPI drift check fails:** Run `pnpm contracts:generate` locally and commit updated `apps/api/openapi.json` and `packages/contracts/src/generated/openapi.ts`.
- **Neon migration job fails:** Confirm `NEON_TEST_DATABASE_URL` (pooled) and `NEON_TEST_DATABASE_URL_UNPOOLED` (direct) secrets are set on the GitHub repository.
