# Phase 5 Technical Note — Jobs and Applications

- **Phase:** 5 (Jobs and applications)
- **Branch:** `feat/phase-5-jobs-applications`
- **Test Gate:** End-to-end apply flow passes (verified company posts job -> unverified blocked -> applicant searches & applies -> recruiter views auto-marking `viewed` & advances pipeline -> applicant sees mapped status & timeline).

---

## 1. Approach

Build verified-company job posting and the end-to-end application lifecycle cleanly inside two dedicated NestJS modules (`JobsModule` and `ApplicationsModule`) and `apps/web` pages (`/jobs`, `/jobs/[jobId]`, `/applications`, `/recruiter/jobs`, `/recruiter/jobs/[jobId]/applications`):

- Reuse `VerifiedCompanyGuard` from Phase 4 on all `/v1/recruiter/jobs*` and `/v1/recruiter/applications*` endpoints so unverified companies (`PENDING` or `REJECTED`) and non-recruiter roles receive `403`.
- Reuse Phase 2 DB lookups (`Rank`, `VesselType`) on `Job` and INR minor-unit integer convention (`salaryMinPaise`, `salaryMaxPaise`, `salaryCurrency = 'INR'`, `salaryPeriod = 'MONTHLY'`).
- Add `Job.location` (`String`) per [ADR 0004](../../adr/0004-job-location-and-status-mapping.md) to support location filtering in `GET /v1/jobs`.
- Enforce strict ownership boundaries:
  - Recruiters may only read/edit/manage jobs and applications belonging to `req.companyContext!.companyId`.
  - Applicants may only read/withdraw their own applications and must have an `ApplicantProfile` completed before applying (`400 PROFILE_REQUIRED` if missing).
- Populate `ProfilesService.getMyProfileSummary.whereTheyApplied` with real Phase 5 applications while keeping optional-chaining safety for legacy unit tests.

## 2. Data Model Changes (`packages/db`)

- Enums:
  - `JobStatus`: `OPEN`, `PAUSED`, `CLOSED`
  - `RecruiterApplicationStage`: `NEW`, `VIEWED`, `SHORTLISTED`, `INTERVIEW`, `OFFERED`, `HIRED`, `REJECTED`
  - `ApplicantApplicationStatus`: `SENT`, `VIEWED`, `SHORTLISTED`, `HIRED`, `REJECTED`, `WITHDRAWN`
- Models:
  - `Job` (`jobs`): `companyId`, `createdByUserId`, `title`, `rankId`, `vesselTypeId`, `location`, `salaryMinPaise`, `salaryMaxPaise`, `salaryCurrency`, `salaryPeriod`, `joinDate`, `durationMonths`, `requiredDocuments: String[]`, `description`, `status`, timestamps; indexed on `(status, joinDate)`, `(companyId, status)`, `(rankId)`, `(vesselTypeId)`, `(location)`.
  - `Application` (`applications`): `jobId`, `applicantUserId`, `recruiterStage`, `applicantStatus`, `attachedDocumentLabels: String[]`, `recruiterNotes`, `tags: String[]`, `viewedAt`, `withdrawnAt`, timestamps; unique `(jobId, applicantUserId)` preventing duplicate applications per job.
  - `ApplicationStatusHistory` (`application_status_history`): `applicationId`, `recruiterStage`, `applicantStatus`, `changedByUserId`, `note`, `createdAt`.
- Migration: `20261210160000_phase5_jobs_applications`.

## 3. Risks & Mitigations

- **Cross-company / cross-applicant data leakage:** Every recruiter job/application lookup checks `job.companyId === companyContext.companyId`, and every applicant withdrawal/detail check verifies `application.applicantUserId === user.userId` with explicit E2E negative (`403`) assertions.
- **Unverified company bypass:** All recruiter endpoints apply `@UseGuards(VerifiedCompanyGuard)`.
- **Open jobs from unverified/rejected companies appearing in search:** Public job search filters strictly on `status: OPEN` AND `company: { verificationStatus: VERIFIED }`.
- **Stage transition consistency:** Status mapping helper (`mapRecruiterStageToApplicantStatus`) lives in `@maritime/validation` and is unit-tested alongside salary/filter validators.

## 4. Test Plan

- **Validation unit tests (`packages/validation`):** `job-dtos.spec.ts` checking salary min/max range rules, stage mapping (`interview`/`offered` -> `shortlisted`), pagination bounds, and document label normalization.
- **API E2E tests (`apps/api/test/phase5-jobs-applications.e2e-spec.ts`):**
  1. Unverified company blocked (`403`) from `POST /v1/recruiter/jobs`.
  2. Verified company creates, edits, pauses, reopens, and searches open jobs with rank/vessel/INR salary/join date/duration/location filters.
  3. One-tap apply enforces completed `ApplicantProfile`, duplicates rejected (`409`), and applicant tracker initially shows `SENT` (`viewedAt: null`).
  4. Recruiter opens application detail -> auto-transitions `NEW -> VIEWED` -> applicant sees `VIEWED` + `viewedAt` timestamp.
  5. Recruiter moves stage through `INTERVIEW` / `OFFERED` (notes + tags stored) -> applicant sees `SHORTLISTED` -> recruiter moves to `HIRED` -> applicant sees `HIRED` + full status history.
  6. Cross-company recruiter access (`403`), cross-applicant withdraw (`403`), recruiter withdraw/post denial (`403`), and profile summary `whereTheyApplied` check.
- **Web unit tests (`apps/web/test/jobs-helpers.spec.ts`)** + full workspace `format:check`, `lint`, `typecheck`, `test`, `test:e2e`, and `build`.
