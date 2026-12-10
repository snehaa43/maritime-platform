# ADR 0003: Private Storage Provider Interface (Local Disk, S3/R2 Signed URLs, Fake)

- **Status:** Accepted
- **Date:** 2026-12-10
- **Phase:** 4 (Companies and verification)

## Context

Company onboarding requires private storage for business registration documents (`application/pdf`, `image/jpeg`, `image/png`, up to 10 MB per `OQ-07`) with short-lived signed download URLs. Neon PostgreSQL stores only metadata. Local development cannot depend on cloud bucket credentials, automated tests cannot hit external object storage, and later phases (Phase 8 applicant document vault) will reuse private file storage.

## Decision

1. Define an `IStorageProvider` interface (`STORAGE_PROVIDER` NestJS token) with three operations: `putObject`, `getSignedDownloadUrl`, and `deleteObject`.
2. Provide three adapters:
   - `LocalDiskStorageAdapter` (`STORAGE_DRIVER=local`): writes bytes to private directory `STORAGE_LOCAL_DIR` (gitignored, outside static public roots) and generates HMAC-SHA256 expiring download URLs verified by `GET /v1/storage/signed` (no direct path traversal allowed).
   - `S3CompatibleStorageAdapter` (`STORAGE_DRIVER=s3`): implements AWS Signature Version 4 (`AWS4-HMAC-SHA256`) REST requests and presigned GET URLs using Node `node:crypto` + `fetch`, compatible with Cloudflare R2 and AWS S3 without adding heavy SDK dependencies.
   - `FakeStorageProvider`: in-memory map for automated unit, E2E, and integration test suites.
3. Validate magic bytes (`%PDF-`, JPEG `FF D8 FF`, PNG `89 50 4E 47`) and decoded byte size (`<= 10 MB`) on upload before invoking `putObject`.

## Consequences

- Switching between local disk in dev and R2/S3 in deployment requires only environment variables (`STORAGE_DRIVER=s3` + `STORAGE_S3_*`).
- Phase 8 can adopt `IStorageProvider` without refactoring company registration storage.
