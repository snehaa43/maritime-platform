# Decisions & Open Questions

This file tracks unresolved PRD items and confirmed security, money, and data rules for Phases 2–5.

---

## Resolved Questions for Phases 2–5 (Confirmed by User 2026-12-10)

| ID    | Phase          | Topic                                                                              | Confirmed Decision / Rule                                                                                                                                                                                                                                                                                                                                                                    | Status   |
| ----- | -------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| OQ-01 | Baseline / Git | Uncommitted Phase 1 changes & git workflow                                         | **Yes:** Commit verified Phase 1 + dev dummy-auth + baseline audit work on `main`, then create short-lived conventional-commit branches per phase.                                                                                                                                                                                                                                           | Resolved |
| OQ-03 | Phase 2 & 5    | Expected salary units & currency (`ApplicantProfile` & `Job`)                      | **INR only:** Store salary in integer minor units (**paise**, `1 INR = 100 paise`) with `currency = 'INR'` and `MONTHLY` pay period (`expectedSalaryPaise` / `salaryMinPaise` / `salaryMaxPaise`).                                                                                                                                                                                           | Resolved |
| OQ-04 | Phase 2        | Seeded lookup lists (`Department`, `Rank`, `VesselType`)                           | **No official list provided:** Seed a curated starter maritime taxonomy (Deck, Engine, Galley, Offshore, Cadet/Student departments & ranks, plus merchant/offshore vessel types) in `packages/db`.                                                                                                                                                                                           | Resolved |
| OQ-05 | Phase 3        | Admin User Detail visibility vs Phase 2 Owner-Only Profile                         | **Yes:** Phase 2 public endpoints remain strictly owner-only (`APPLICANT`). Phase 3 `GET /v1/admin/users/:id` (strictly admin role + TOTP MFA + permissioned) returns user account metadata + linked applicant profile summary / company memberships.                                                                                                                                        | Resolved |
| OQ-06 | Phase 4        | Company auto-approval vs manual review & `COMPANY_ADMIN` promotion                 | **Yes:** All submitted companies remain `PENDING` for Verification Officer / Super Admin manual review (never auto-approved), with `requiresExtraProof = true` when business email domain ≠ website host or uses a free email provider. Creating a company promotes a `RECRUITER` creator to `COMPANY_ADMIN`; single company per user; `APPLICANT` accounts rejected from recruiter invites. | Resolved |
| OQ-07 | Phase 4        | Registration document upload rules (`StorageProvider`)                             | **Yes:** Allowed MIME types `application/pdf`, `image/jpeg`, `image/png`, maximum **10 MB** (`10 * 1024 * 1024` bytes) per registration file.                                                                                                                                                                                                                                                | Resolved |
| OQ-08 | Phase 5        | Recruiter stage ↔ Applicant status mapping & `Application` attached-document shape | **Yes:** Map `new → sent`, `viewed → viewed`, `shortlisted / interview / offered → shortlisted`, `hired → hired`, `rejected → rejected` (+ applicant `withdrawn`); store attached document selection structure (`attachedDocuments` metadata array) on `Application` without building Phase 8 uploads/vault.                                                                                 | Resolved |

---

## Active Infrastructure Blocker

| ID    | Phase        | Topic                        | Status Details                                                                                                                                                                                                                                                  | Status                   |
| ----- | ------------ | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| OQ-02 | Infra / Neon | Neon PostgreSQL connectivity | `ep-green-hall-beg2t2te.c-9.us-east-2.aws.neon.tech` returned `ENOTFOUND` / `P1001` during baseline audit & DB check. Local Redis and unit/e2e/build checks work offline, while Prisma migrations and real-DB integration tests require live Neon connectivity. | Blocked (Network / Neon) |

---

## Inherited PRD Open Questions (`PRD §19`, Future Phases 6–11)

- **Pricing & quota tiers (Phase 6–7):** Final prices and daily quotas for `Pro`, `Business`, and top-up packs (`Basic` = 10 CV views/day).
- **Billing, tax & refunds (Phase 7):** Supported currencies, GST/VAT tax calculation, invoice formatting, refund/cancellation rules, annual vs monthly billing, trial periods.
- **Document vault details (Phase 8):** Final list of seafarer document types, max file sizes, expiry reminder windows, and data retention policy.
- **SMS countries (Phase 1+):** Currently restricted to India (`+91`); future country expansion & DLT/10DLC templates TBD.
- **Legal copy (Phase 11):** Final Terms of Service, Privacy Policy, and Recruiter Code of Conduct text (placeholder consent `2026-12-v1` active in Phase 1).
- **Contact visibility option (Future):** PRD default makes applicant contact details visible to verified recruiters without masking; optional hiding remains open for post-MVP decision.
