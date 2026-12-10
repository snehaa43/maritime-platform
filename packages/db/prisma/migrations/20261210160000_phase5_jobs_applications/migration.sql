-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('OPEN', 'PAUSED', 'CLOSED');

-- CreateEnum
CREATE TYPE "RecruiterApplicationStage" AS ENUM ('NEW', 'VIEWED', 'SHORTLISTED', 'INTERVIEW', 'OFFERED', 'HIRED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ApplicantApplicationStatus" AS ENUM ('SENT', 'VIEWED', 'SHORTLISTED', 'HIRED', 'REJECTED', 'WITHDRAWN');

-- CreateTable
CREATE TABLE "jobs" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "created_by_user_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "rank_id" TEXT NOT NULL,
    "vessel_type_id" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "salary_min_paise" INTEGER NOT NULL,
    "salary_max_paise" INTEGER,
    "salary_currency" TEXT NOT NULL DEFAULT 'INR',
    "salary_period" TEXT NOT NULL DEFAULT 'MONTHLY',
    "join_date" DATE NOT NULL,
    "duration_months" INTEGER NOT NULL,
    "required_documents" TEXT[],
    "description" TEXT,
    "status" "JobStatus" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "applications" (
    "id" TEXT NOT NULL,
    "job_id" TEXT NOT NULL,
    "applicant_user_id" TEXT NOT NULL,
    "recruiter_stage" "RecruiterApplicationStage" NOT NULL DEFAULT 'NEW',
    "applicant_status" "ApplicantApplicationStatus" NOT NULL DEFAULT 'SENT',
    "attached_document_labels" TEXT[],
    "recruiter_notes" TEXT,
    "tags" TEXT[],
    "viewed_at" TIMESTAMP(3),
    "withdrawn_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_status_history" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "recruiter_stage" "RecruiterApplicationStage" NOT NULL,
    "applicant_status" "ApplicantApplicationStatus" NOT NULL,
    "changed_by_user_id" TEXT,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "application_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "jobs_status_join_date_idx" ON "jobs"("status", "join_date");

-- CreateIndex
CREATE INDEX "jobs_company_id_status_idx" ON "jobs"("company_id", "status");

-- CreateIndex
CREATE INDEX "jobs_rank_id_idx" ON "jobs"("rank_id");

-- CreateIndex
CREATE INDEX "jobs_vessel_type_id_idx" ON "jobs"("vessel_type_id");

-- CreateIndex
CREATE INDEX "jobs_location_idx" ON "jobs"("location");

-- CreateIndex
CREATE UNIQUE INDEX "applications_job_id_applicant_user_id_key" ON "applications"("job_id", "applicant_user_id");

-- CreateIndex
CREATE INDEX "applications_job_id_recruiter_stage_created_at_idx" ON "applications"("job_id", "recruiter_stage", "created_at");

-- CreateIndex
CREATE INDEX "applications_applicant_user_id_applicant_status_created_at_idx" ON "applications"("applicant_user_id", "applicant_status", "created_at");

-- CreateIndex
CREATE INDEX "application_status_history_application_id_created_at_idx" ON "application_status_history"("application_id", "created_at");

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_rank_id_fkey" FOREIGN KEY ("rank_id") REFERENCES "ranks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_vessel_type_id_fkey" FOREIGN KEY ("vessel_type_id") REFERENCES "vessel_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_applicant_user_id_fkey" FOREIGN KEY ("applicant_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_status_history" ADD CONSTRAINT "application_status_history_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_status_history" ADD CONSTRAINT "application_status_history_changed_by_user_id_fkey" FOREIGN KEY ("changed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
