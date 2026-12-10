# Operations & Deployment Runbook

## 1. Local Development Setup

### Prerequisites

- Node.js `22.x`, pnpm `10.x`
- Redis running locally (`redis://127.0.0.1:6379`)
- Neon PostgreSQL project (pooled `DATABASE_URL` and direct `DATABASE_URL_UNPOOLED`)

### First-Time Setup

1. Copy every `.env.example` into `.env`:
   - `packages/db/.env` (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`)
   - `apps/api/.env` (database, Redis, JWT/OTP/CSRF/TOTP secrets, optional Resend/Message Central, optional `SEED_SUPER_ADMIN_EMAIL` / `SEED_SUPER_ADMIN_PASSWORD`)
   - `apps/web/.env` (`NEXT_PUBLIC_API_BASE_URL=http://localhost:3001`, optional `NEXT_PUBLIC_DEMO_AUTH_ENABLED=true`)
   - `apps/admin/.env` (`NEXT_PUBLIC_API_BASE_URL=http://localhost:3001`)
2. Bootstrap dependencies, Prisma client generation, and package builds:
   ```bash
   pnpm bootstrap
   ```
3. Run migrations and seeds against Neon (direct connection used by Prisma CLI):
   ```bash
   pnpm db:migrate:deploy && pnpm db:seed
   ```
   `pnpm db:seed` runs four idempotent seeders:
   - System metadata check (`phase0`)
   - 7 RBAC roles & permissions (`seedRbac`)
   - Maritime departments (`5`), ranks (`23`), and vessel types (`11`) (`seedLookups`)
   - Optional initial `SUPER_ADMIN` user when `SEED_SUPER_ADMIN_EMAIL` and `SEED_SUPER_ADMIN_PASSWORD` are set (`seedSuperAdmin`)
   - Optional non-production demo accounts when `NODE_ENV !== 'production'` (`seedDemoUsers`)
4. Start API (`:3001`), Web (`:3000`), and Admin (`:3002`):
   ```bash
   pnpm dev
   ```

## 2. Seeding the First Super Admin

1. Export `SEED_SUPER_ADMIN_EMAIL` and `SEED_SUPER_ADMIN_PASSWORD` (at least 10 chars with uppercase, lowercase, digit, special char) in `packages/db/.env` or `apps/api/.env`.
2. Run `pnpm db:seed`. The seed creates an active `SUPER_ADMIN` user with `emailVerifiedAt` set.
3. Visit `apps/admin` `/login`, enter email + password (Step 1), enter Email OTP (Step 2), scan the returned `otpauthUri` authenticator QR / secret (Step 3), and store the returned one-time recovery codes safely.

## 3. Migrations & OpenAPI Contracts

- **Create migration locally (without deploying to production):**
  Write or inspect `packages/db/prisma/schema.prisma`, generate SQL (`prisma migrate diff` or `prisma migrate dev` against dev DB), and apply via:
  ```bash
  pnpm db:migrate:deploy
  ```
- **Regenerate OpenAPI & typed contracts:**
  ```bash
  pnpm contracts:generate
  ```

## 4. Common Failures

- **`P1001: Can't reach database server ... neon.tech:5432`**: Check outbound DNS/network access, confirm `DATABASE_URL_UNPOOLED` has `?sslmode=require`, and verify your Neon compute branch is active.
- **`EnvValidationError` on startup**: Compare `.env` against `.env.example`; JWT/CSRF/OTP/TOTP secrets require at least 32 characters (64 hex chars for `TOTP_ENCRYPTION_KEY`), and `DEV_AUTH_DUMMY_MODE=true` is rejected when `NODE_ENV=production`.
- **`@typescript-eslint/no-misused-promises` or missing React Aria types in Next apps**: Re-run `pnpm contracts:generate` and build `@maritime/ui` + `@maritime/validation` via `pnpm exec turbo run build --filter=@maritime/db --filter=@maritime/ui --filter=@maritime/validation --filter=@maritime/contracts`.
- **`Turborepo` concurrent `prisma generate` + `@maritime/db#lint` race**: Warm `@maritime/db` build cache first with `pnpm exec turbo run build --filter=@maritime/db` before running `pnpm lint`.

## 5. Production Deploy Notes (Phase 5 Deploy Checkpoint — Not Executed)

1. **Neon PostgreSQL:**
   - Assign the **pooled** connection string (`-pooler...`) to `DATABASE_URL` in Render (`apps/api` runtime).
   - Assign the **direct unpooled** connection string to `DATABASE_URL_UNPOOLED` for CI / release `pnpm db:migrate:deploy && pnpm db:seed`.
2. **Render (`apps/api`):**
   - Build command: `pnpm install --frozen-lockfile && pnpm --filter @maritime/api... build`
   - Release command: `pnpm --filter @maritime/db migrate:deploy`
   - Start command: `node apps/api/dist/main.js`
   - Required env: `NODE_ENV=production`, `DEV_AUTH_DUMMY_MODE=false`, `CORS_ORIGINS=https://app.example.com,https://admin.example.com`, 32+ char secrets, Redis URL, Resend (`RESEND_API_KEY`, `EMAIL_FROM`), Message Central (`MESSAGE_CENTRAL_CUSTOMER_ID`, `MESSAGE_CENTRAL_AUTH_KEY`), and `STORAGE_DRIVER=s3` + R2/S3 credentials (`LocalDiskStorageAdapter` uses ephemeral local disk and is for development only).
3. **Vercel Project 1 (`apps/web`):**
   - Root Directory: `apps/web` (with monorepo root install)
   - Env: `NEXT_PUBLIC_API_BASE_URL=https://api.example.com`, `NEXT_PUBLIC_DEMO_AUTH_ENABLED=false`
4. **Vercel Project 2 (`apps/admin` — separate domain/origin):**
   - Root Directory: `apps/admin`
   - Env: `NEXT_PUBLIC_API_BASE_URL=https://api.example.com`
   - Ensure admin subdomain is included in API `CORS_ORIGINS` and cookie domain settings match cross-origin TLS requirements (`SameSite=None; Secure` if API and Vercel apps live on distinct domains, or proxy `/v1/*` per origin).
