# ADR 0004: Job Location Field and Recruiter-to-Applicant Status Mapping

- **Status:** Accepted
- **Date:** 2026-12-10
- **Phase:** Phase 5 (Jobs and applications)
- **PRD References:** Section 5 (Applicant application tracker), Section 6 (Recruiter applicant pipeline), Section 14 (Data model)

---

## Context

Two small gaps appear between PRD Sections 5/6 and Section 14 when designing Phase 5:

1. **Missing `location` column on `Job`:** PRD Section 14 omits a `location` column on the `Job` table, while PRD Section 5 and the Phase 5 specification explicitly require applicant job search filters for `location` (alongside rank, vessel type, salary, join date, and contract duration).
2. **Recruiter pipeline stages vs. applicant visible statuses:** PRD Section 6 lists 7 recruiter stages (`new`, `viewed`, `shortlisted`, `interview`, `offered`, `hired`, `rejected`), while PRD Section 5 defines 5 core applicant-visible tracker statuses (`sent`, `viewed`, `shortlisted`, `rejected`, `hired`), plus applicant withdrawal (`withdrawn`).

## Decision

1. **Add indexed `location` field to `Job`:**
   - Add `location: String` on `Job` (`jobs.location`), normalized/trimmed at input and indexed (`@@index([location])`) alongside composite `(status, joinDate)`, `(companyId, status)`, `(rankId)`, and `(vesselTypeId)` indexes for fast paginated search.
2. **Deterministic server-side stage-to-status mapping (`mapRecruiterStageToApplicantStatus`):**
   - Store both `recruiterStage` (`RecruiterApplicationStage`) and derived `applicantStatus` (`ApplicantApplicationStatus`) on `Application` and append a row to `ApplicationStatusHistory` (`application_status_history`) on every stage change or view transition:
     - `NEW` -> `SENT`
     - `VIEWED` -> `VIEWED`
     - `SHORTLISTED` | `INTERVIEW` | `OFFERED` -> `SHORTLISTED`
     - `HIRED` -> `HIRED`
     - `REJECTED` -> `REJECTED`
   - Applicant-initiated withdrawal sets `applicantStatus = WITHDRAWN` and `withdrawnAt = now()`, preventing further stage transitions after withdrawal or finalization (`HIRED` / `REJECTED` / `WITHDRAWN` rules validated on the server).
   - Opening application detail (`GET /v1/recruiter/applications/:applicationId`) while `recruiterStage === 'NEW'` automatically advances `NEW -> VIEWED`, sets `applicantStatus = VIEWED`, records `viewedAt`, and inserts an `ApplicationStatusHistory` entry so applicants reliably see whether and when their application was viewed.
3. **Document selection without building Phase 8 vault:**
   - `Application.attachedDocumentLabels` (`String[]`, bounded to max 10 items) captures the list of document labels/types selected by the applicant during one-tap apply (matched against the job's `requiredDocuments` checklist). Document upload, binary storage for applicant vaults, and expiry tracking remain strictly deferred to Phase 8.

## Consequences

- Applicants never see premature internal recruiter stages (`INTERVIEW` / `OFFERED`) until offered/hired, while still observing accurate `viewedAt` timestamps and `SHORTLISTED` progress.
- Full status history and recruiter notes/tags remain internal to verified company members of the job's owning company (`403` across companies).
