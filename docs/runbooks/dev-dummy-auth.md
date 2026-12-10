# Local Development Dummy Auth & Seeded Accounts

This runbook documents the non-production dummy accounts and local OTP fallback mode used for testing Phase 1 **signup**, **login**, **OTP verification**, **identifier linking**, **password setup**, and **session revocation** in Chrome before Resend and Message Central credentials are configured.

---

## 1. Safety & Environment Guardrails

Dummy authentication is **strictly limited to local development** and cannot be activated in staging/production or test runs:

| Layer                         | Variable                                                    | Behavior                                                                                                                                               | Production Safeguard                                                                                                                                                |
| ----------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database seed (`packages/db`) | `SEED_DEMO_USERS=true`                                      | Seeds 3 demo user accounts idempotently with accepted consent records and audit log entries.                                                           | Refused/ignored when `NODE_ENV=production` (`seedDemoUsers()` throws if called in production).                                                                      |
| NestJS API (`apps/api`)       | `DEV_AUTH_DUMMY_MODE=true`<br>`DEV_DUMMY_OTP_CODE="123456"` | Uses `DevDummyEmailProvider` and `DevDummySmsProvider` **only** when `NODE_ENV=development` and real Resend / Message Central credentials are missing. | API startup (`validateApiEnv`) throws immediately if `NODE_ENV=production` and `DEV_AUTH_DUMMY_MODE=true`. Test suite (`NODE_ENV=test`) never activates dummy mode. |
| Next.js Web (`apps/web`)      | `NEXT_PUBLIC_DEMO_AUTH_ENABLED=true`                        | Shows quick-fill helper bars on `/register`, `/verify-otp`, and `/login`.                                                                              | Defaults to `false`; UI helpers are omitted unless explicitly enabled.                                                                                              |

### What Is Still Enforced Identically to Production

Dummy mode only replaces external email/SMS transport and seeds dummy rows—all Phase 1 security controls continue running in full:

- Double-submit CSRF cookie + `x-csrf-token` validation (`mp_csrf`)
- Redis resend cooldown (`60s`), per-email/phone/device/IP rate limits, daily global SMS counter, and `15m` failed-attempt lockouts
- `5m` OTP expiry, max `5` verification attempts, single-use OTP consumption, and keyed SHA-256 HMAC verification for email OTPs
- Argon2id password hashing and policy validation (`>= 6` characters, `>= 1` uppercase letter, `>= 1` special character)
- Rotating refresh tokens with reuse detection and RBAC enforcement

---

## 2. Environment Configuration

### Safe `.env.example` Defaults

All `.env.example` files leave dummy mode disabled by default (`false`).

1. **`packages/db/.env`**
   ```env
   NODE_ENV=development
   SEED_DEMO_USERS=true
   ```
2. **`apps/api/.env`**
   ```env
   NODE_ENV=development
   DEV_AUTH_DUMMY_MODE=true
   DEV_DUMMY_OTP_CODE="123456"
   ```
3. **`apps/web/.env`**
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:4000
   NEXT_PUBLIC_APP_NAME="Maritime Recruitment Platform"
   NEXT_PUBLIC_DEMO_AUTH_ENABLED=true
   ```

> Remember to rebuild `apps/web` (`pnpm --filter @maritime/web build`) if running `next start` after toggling `NEXT_PUBLIC_*` variables, since Next.js inlines `NEXT_PUBLIC_*` values at build time.

---

## 3. Seeded Dummy Accounts (`packages/db`)

Run the seed command once Neon PostgreSQL env vars are set:

```bash
pnpm db:seed
```

This creates (or skips if already present) the following non-production accounts in `users`, along with `TERMS_AND_PRIVACY` and `RECRUITER_CONTACT_VISIBILITY` `consent_records` (`2026-12-v1`):

| Role                   | Email                        | Phone (E.164)   | Password             | Intended Test Cases                                                                                                                                    |
| ---------------------- | ---------------------------- | --------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `APPLICANT` (Seafarer) | `seafarer.demo@example.com`  | `+919876543210` | `Seafarer@123`       | Email password login, `+91` phone password login, Email OTP login, Phone OTP login, duplicate conflict (`409`) during signup                           |
| `APPLICANT` (Seafarer) | `seafarer.otp@example.com`   | _Not linked_    | _Not set (OTP-only)_ | Passwordless Email OTP login, linking a secondary `+91` phone number (`POST /v1/auth/link/*`), setting an optional password (`POST /v1/auth/password`) |
| `RECRUITER`            | `recruiter.demo@example.com` | `+919876543211` | `Recruiter@123`      | Recruiter login (Email, `+91` Phone, or Password) and RBAC checks                                                                                      |

> Note: Admin accounts (`SUPER_ADMIN` etc.) are **not** dummy-seeded by `SEED_DEMO_USERS`. Seed your initial super admin separately via `SEED_SUPER_ADMIN_EMAIL` and `SEED_SUPER_ADMIN_PASSWORD` when ready.

---

## 4. Testing Flows Locally in Chrome

Start Redis (`127.0.0.1:6379`), build/start `apps/api` (`http://localhost:4000`), and start `apps/web` (`http://localhost:3000` or `http://localhost:3001`):

1. **Password Login (`/login` -> `Password` tab)**
   - Click **Demo Seafarer** or **Demo Recruiter** in the quick-fill bar (or enter `seafarer.demo@example.com` / `Seafarer@123`).
   - Toggle between `Email` and `Phone (+91)` (`+919876543210` / `Seafarer@123`).
   - After signing in, verify active sessions, single-device revoke, `Sign out`, and `Sign out everywhere`.

2. **Passwordless OTP Login (`/login` -> `Email OTP` or `Phone OTP` tab)**
   - Enter `seafarer.demo@example.com`, `seafarer.otp@example.com`, or `+919876543210`.
   - Submit **Send sign-in code** to reach `/verify-otp`.
   - Enter `123456` (or click **Use dummy code (123456)**) and verify.
   - Check the API terminal for log lines like:
     - `[DevDummyEmailProvider] [DEV DUMMY EMAIL] to=seafarer.otp@example.com subject="..." otp=123456`
     - `[DevDummySmsProvider] [DEV DUMMY SMS] to=+919876543210 otp=123456 verificationId=dev-mc-...`

3. **New Account Signup (`/register`)**
   - Pick **I'm a seafarer** or **I'm a recruiter** and choose **Email OTP** or **Phone OTP (+91)**.
   - Click **Fill dummy signup data** (generates a unique `@example.com` address, valid `+919876xxxxxx` phone, compliant password, and checks both required consents) or enter any custom email / `+91` mobile number.
   - Submit **Send verification code**, then enter `123456` on `/verify-otp`.

4. **Link Second Identifier & Set Password (`/login` when signed in)**
   - Sign in as `seafarer.otp@example.com` via `Email OTP` (`123456`).
   - Use **Link second identifier** with a new `+91` phone (for example `+919876000099`), verify with `123456`, then test linking `+919876543210` on a new account to confirm `409 Conflict` prevents auto-merging.

---

## 5. Switching to Real Providers (Resend & Message Central)

When you add real credentials to `apps/api/.env`:

1. Set `RESEND_API_KEY` + `EMAIL_FROM` and/or `MESSAGE_CENTRAL_CUSTOMER_ID` + `MESSAGE_CENTRAL_KEY` in `apps/api/.env`.
2. `ProvidersModule` automatically switches to `ResendEmailProvider` / `MessageCentralSmsProvider` as soon as those credentials are non-empty, even while `DEV_AUTH_DUMMY_MODE=true`.
3. Before deploying or running production checks, set all dummy flags to `false`:
   - `DEV_AUTH_DUMMY_MODE=false` (`apps/api/.env`)
   - `SEED_DEMO_USERS=false` (`packages/db/.env`)
   - `NEXT_PUBLIC_DEMO_AUTH_ENABLED=false` (`apps/web/.env`)

---

## 6. Troubleshooting

- **`429 OTP_RESEND_COOLDOWN` / rate limit errors:** Real Redis cooldowns (`60s`) and hourly limits remain active in dummy mode. Wait for the countdown timer or target a fresh synthetic identifier.
- **`409 ACCOUNT_EXISTS` on `/register`:** `seafarer.demo@example.com` and `recruiter.demo@example.com` are already seeded; use a new address/number (or click **Fill dummy signup data** again for a fresh suffix).
- **Email/Phone send returns `503 *_PROVIDER_NOT_CONFIGURED`:** Confirm `NODE_ENV=development` and `DEV_AUTH_DUMMY_MODE=true` are set in `apps/api/.env`, and restart `apps/api`.
- **Quick-fill buttons are missing in Chrome:** Ensure `NEXT_PUBLIC_DEMO_AUTH_ENABLED=true` is in `apps/web/.env`, rebuild `@maritime/web` if using `next start`, and restart `apps/web`.
