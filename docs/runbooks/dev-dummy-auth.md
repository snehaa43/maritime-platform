# Demo Auth & Seeded Account (OTP-Only)

This runbook documents the single OTP-only demo account (`marine@example.com`) and dummy OTP fallback (`123456`) used for testing **signup**, **OTP login**, **identifier linking**, and **session management** before Resend and Message Central credentials are configured.

---

## 1. Environment Configuration & Guardrails

| Layer                         | Variable                                                    | Behavior                                                                                                                                      | Safeguard                                                                                                          |
| ----------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Database seed (`packages/db`) | `SEED_DEMO_USERS=true`                                      | Seeds `marine@example.com` (`APPLICANT`, OTP-only) idempotently with accepted consent records and audit log entry.                            | Ignored in production unless `ALLOW_DEMO_DEPLOYMENT=true`.                                                         |
| NestJS API (`apps/api`)       | `DEV_AUTH_DUMMY_MODE=true`<br>`DEV_DUMMY_OTP_CODE="123456"` | Uses `DevDummyEmailProvider`, `DevDummySmsProvider`, and fixed email OTP `123456` when real Resend / Message Central credentials are missing. | Rejected when `NODE_ENV=production` unless `ALLOW_DEMO_DEPLOYMENT=true`. Test runs (`NODE_ENV=test`) never use it. |
| Next.js Web (`apps/web`)      | `NEXT_PUBLIC_DEMO_AUTH_ENABLED=true`                        | Shows one-click quick-fill helpers for `marine@example.com` and OTP `123456` on `/register`, `/verify-otp`, and `/login`.                     | Defaults to `false`; UI helpers are omitted unless explicitly enabled.                                             |

### Security Controls Still Enforced

Dummy OTP mode only replaces external email/SMS delivery and seeds the demo user—all auth protections remain active:

- Double-submit CSRF cookie + `x-csrf-token` validation (`mp_csrf`)
- Redis resend cooldown (`60s`), per-email/phone/device/IP rate limits, daily global SMS counter, and `15m` failed-attempt lockouts
- `5m` OTP expiry, max `5` verification attempts, single-use OTP consumption, and keyed SHA-256 HMAC verification for email OTPs
- Rotating refresh tokens with reuse detection and RBAC enforcement

---

## 2. Environment Setup

### Local Development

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

### Hosted Demo Deployment (`NODE_ENV=production`)

To run this OTP demo on a hosted deployment (such as Vercel) while Resend / Message Central are unconfigured, explicitly opt in with:

```env
ALLOW_DEMO_DEPLOYMENT=true
DEV_AUTH_DUMMY_MODE=true
DEV_DUMMY_OTP_CODE="123456"
NEXT_PUBLIC_DEMO_AUTH_ENABLED=true
```

---

## 3. Seeded Demo Account (`packages/db`)

Run the seed command once PostgreSQL env vars are configured (add `ALLOW_DEMO_DEPLOYMENT=true` if seeding with `NODE_ENV=production`):

```bash
pnpm db:seed
```

This creates (or skips if already present) the single OTP-only demo account in `users`, along with `TERMS_AND_PRIVACY` and `RECRUITER_CONTACT_VISIBILITY` `consent_records` (`2026-12-v1`):

| Role                   | Email                | Phone (E.164) | Login Method   | OTP Code |
| ---------------------- | -------------------- | ------------- | -------------- | -------- |
| `APPLICANT` (Seafarer) | `marine@example.com` | _Not linked_  | Email OTP only | `123456` |

> Note: Admin accounts (`SUPER_ADMIN` etc.) are **not** seeded by `SEED_DEMO_USERS`. Configure your initial super admin separately via `SEED_SUPER_ADMIN_EMAIL` and `SEED_SUPER_ADMIN_PASSWORD` when ready.

---

## 4. Testing Auth Flows (OTP-Only)

1. **OTP Login (`/login`)**
   - On the **Email OTP** tab, click **Use demo account (marine@example.com)** (or type `marine@example.com`).
   - Click **Send sign-in code** to continue to `/verify-otp`.
   - Enter `123456` (or click **Use demo code (123456)**) and click **Verify & continue**.
   - Phone OTP login is also available via the **Phone OTP** tab for any registered `+91` mobile number (`123456` in dummy mode).

2. **New Account Signup (`/register`)**
   - Pick **I'm a seafarer** or **I'm a recruiter** and choose **Email OTP** or **Phone OTP (+91)**.
   - Click **Fill dummy signup data** (generates a unique `@example.com` email / `+91` phone and checks both required consents) or enter custom details.
   - Click **Send verification code**, then enter `123456` on `/verify-otp`.

3. **Link Second Identifier (`/login` when signed in)**
   - After signing in with `marine@example.com`, you can link a `+91` phone number under **Link second identifier** using `123456`.
   - Manage active device sessions, `Sign out`, or `Sign out everywhere`.

---

## 5. Switching to Real Providers (Resend & Message Central)

When ready to send real emails and SMS:

1. Set `RESEND_API_KEY` + `EMAIL_FROM` and/or `MESSAGE_CENTRAL_CUSTOMER_ID` + `MESSAGE_CENTRAL_KEY` in `apps/api` env vars.
2. `ProvidersModule` switches automatically to `ResendEmailProvider` / `MessageCentralSmsProvider`.
3. Disable all demo flags:
   - `DEV_AUTH_DUMMY_MODE=false`
   - `ALLOW_DEMO_DEPLOYMENT=false`
   - `SEED_DEMO_USERS=false`
   - `NEXT_PUBLIC_DEMO_AUTH_ENABLED=false`

---

## 6. Troubleshooting

- **`429 OTP_RESEND_COOLDOWN` / rate limit errors:** Real Redis cooldowns (`60s`) and hourly limits remain active in demo mode. Wait for the countdown timer or use a fresh email/phone.
- **`409 ACCOUNT_EXISTS` on `/register`:** `marine@example.com` is already seeded for sign-in; use `/login` for `marine@example.com` or click **Fill dummy signup data** on `/register` for a unique address.
- **OTP start returns `503 *_PROVIDER_NOT_CONFIGURED`:** Ensure `DEV_AUTH_DUMMY_MODE=true` is set (and `ALLOW_DEMO_DEPLOYMENT=true` if `NODE_ENV=production`).
- **Quick-fill buttons are missing in UI:** Ensure `NEXT_PUBLIC_DEMO_AUTH_ENABLED=true` is set at build time for `apps/web`.
