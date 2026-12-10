# Changelog

All notable changes to this project follow [Conventional Commits](https://www.conventionalcommits.org/).

## [Unreleased]

### Phase 2 – Applicant Profile

- `feat(profile)`: add DB-backed `Department`, `Rank`, and `VesselType` lookup tables with starter maritime taxonomy seed (`seedLookups`).
- `feat(profile)`: add `ApplicantProfile`, `ApplicantProfileVesselType`, and `SeaService` Prisma models + migration `20261210130000_phase2_applicant_profile`.
- `feat(profile)`: add `LookupsModule`, owner-only `ProfilesModule`, pure-TS PDF 1.4 export (`ProfilePdfService`), DTO validation in `@maritime/validation`, and regenerated `@maritime/contracts`.
- `feat(profile)`: add `@maritime/ui` form/card/badge/header components and `apps/web` `/profile` & `/profile/summary` pages.

### Phase 1 – Auth and Accounts

- `feat(auth)`: implement 7-role RBAC schema, Email OTP (Resend interface), Phone OTP (Message Central VerifyNow interface), rotating JWT sessions with reuse detection, admin TOTP MFA + isolated cookies, append-only `AuditLog`, `@maritime/ui` auth shell, `apps/web` auth screens, local dev dummy auth mode, and Phase 0/1 baseline audit.

### Phase 0 – Foundation

- `chore`: initialize `maritime-platform` pnpm + Turborepo monorepo (`apps/web`, `apps/admin`, `apps/api`, `apps/mobile`), Prisma 7 + Neon split, NestJS `/health` & OpenAPI pipeline, shared config/validation/contracts packages, and GitHub Actions CI.
