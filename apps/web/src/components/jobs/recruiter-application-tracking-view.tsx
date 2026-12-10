'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { JobItem, RecruiterApplicationItem } from '@maritime/contracts';
import { JOB_STATUS_VALUES, type JobStatusValue } from '@maritime/validation';
import { AlertBanner, Badge, CheckboxField, Card, SelectField, TextField } from '@maritime/ui';
import { JOBS_COPY } from '../../copy/jobs';
import { createBrowserApiClient, formatApiErrorMessage } from '../../lib/auth-client';
import {
  formatJobSalaryRange,
  jobStatusTone,
  summarizeJobApplications,
} from '../../lib/jobs-helpers';
import { MaritimePageBanner } from '../profile/maritime-page-banner';
import { RecruiterHeader } from './recruiter-header';

export function RecruiterApplicationTrackingView() {
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [applicationsByJobId, setApplicationsByJobId] = useState<
    Record<string, RecruiterApplicationItem[]>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [verifiedBlockedReason, setVerifiedBlockedReason] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | JobStatusValue>('ALL');
  const [onlyWithApplicants, setOnlyWithApplicants] = useState(false);

  useEffect(() => {
    let active = true;
    const client = createBrowserApiClient();

    async function loadTracking(): Promise<void> {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        await client.getVerifiedCompanyStatus();
      } catch (error: unknown) {
        if (active) {
          setVerifiedBlockedReason(formatApiErrorMessage(error));
          setIsLoading(false);
        }
        return;
      }

      const jobsRes = await client.listRecruiterJobs({ page: 1, limit: 50 });
      if (!active) return;
      const loadedJobs = jobsRes.data.items;
      setJobs(loadedJobs);

      const jobsWithApplicants = loadedJobs.filter((job) => job.applicationsCount > 0);
      if (jobsWithApplicants.length === 0) {
        setApplicationsByJobId({});
        return;
      }

      const appResponses = await Promise.all(
        jobsWithApplicants.map(async (job) => {
          const res = await client.listCompanyJobApplications(job.id, { page: 1, limit: 50 });
          return [job.id, res.data.items] as const;
        }),
      );
      if (!active) return;

      const grouped: Record<string, RecruiterApplicationItem[]> = {};
      for (const [jobId, items] of appResponses) {
        grouped[jobId] = items;
      }
      setApplicationsByJobId(grouped);
    }

    loadTracking()
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(formatApiErrorMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const overview = useMemo(
    () => summarizeJobApplications(jobs, applicationsByJobId),
    [jobs, applicationsByJobId],
  );

  const filteredRows = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return overview.rows.filter((row) => {
      if (statusFilter !== 'ALL' && row.job.status !== statusFilter) {
        return false;
      }
      if (onlyWithApplicants && row.totalApplied === 0) {
        return false;
      }
      if (!query) return true;
      const haystack =
        `${row.job.title} ${row.job.rankName} ${row.job.vesselTypeName} ${row.job.location}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [overview.rows, searchTerm, statusFilter, onlyWithApplicants]);

  return (
    <div className="maritime-page-bg min-h-screen">
      <RecruiterHeader activePath="/recruiter/applications" />

      <main className="portal-main relative mx-auto max-w-5xl space-y-6 px-6 py-8">
        <MaritimePageBanner
          size="wide"
          eyebrow="Recruiter workspace"
          title={JOBS_COPY.recruiterTracking.title}
          subtitle={JOBS_COPY.recruiterTracking.subtitle}
        />

        {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}

        {isLoading ? (
          <Card title={JOBS_COPY.recruiterTracking.title}>
            <p className="text-sm text-[#64748B]">Loading applicant tracking metrics...</p>
          </Card>
        ) : verifiedBlockedReason ? (
          <Card
            title={JOBS_COPY.recruiterJobs.verificationBlockedTitle}
            subtitle={JOBS_COPY.recruiterTracking.subtitle}
          >
            <div className="space-y-4">
              <AlertBanner tone="info">{verifiedBlockedReason}</AlertBanner>
              <Link
                href="/company"
                className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white"
              >
                {JOBS_COPY.recruiterJobs.goToCompanyLink}
              </Link>
            </div>
          </Card>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card title={JOBS_COPY.recruiterTracking.summaryJobsLabel}>
                <p className="text-3xl font-bold text-[#0B2545]">{overview.totalJobs}</p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {overview.openJobs} {JOBS_COPY.recruiterTracking.summaryOpenJobsSuffix}
                </p>
              </Card>
              <Card title={JOBS_COPY.recruiterTracking.summaryApplicantsLabel}>
                <p className="text-3xl font-bold text-[#0B2545]">{overview.totalApplicants}</p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {JOBS_COPY.recruiterTracking.summaryApplicantsHint}
                </p>
              </Card>
              <Card title={JOBS_COPY.recruiterTracking.summaryNewLabel}>
                <p className="text-3xl font-bold text-[#B45309]">{overview.newToReview}</p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {JOBS_COPY.recruiterTracking.summaryNewHint}
                </p>
              </Card>
              <Card title={JOBS_COPY.recruiterTracking.summaryHiredLabel}>
                <p className="text-3xl font-bold text-[#047857]">{overview.hiredCount}</p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {JOBS_COPY.recruiterTracking.summaryHiredHint}
                </p>
              </Card>
            </div>

            <Card title={JOBS_COPY.recruiterTracking.filterCardTitle}>
              <div className="grid gap-4 md:grid-cols-3 md:items-end">
                <TextField
                  label={JOBS_COPY.recruiterTracking.searchLabel}
                  name="trackingSearch"
                  placeholder={JOBS_COPY.recruiterTracking.searchPlaceholder}
                  value={searchTerm}
                  onChange={setSearchTerm}
                />
                <SelectField
                  label={JOBS_COPY.recruiterTracking.statusLabel}
                  name="trackingStatus"
                  value={statusFilter}
                  onChange={(val) => setStatusFilter(val as 'ALL' | JobStatusValue)}
                  options={[
                    { value: 'ALL', label: JOBS_COPY.recruiterTracking.allStatusesOption },
                    ...JOB_STATUS_VALUES.map((st) => ({ value: st, label: st })),
                  ]}
                />
                <div className="pb-2">
                  <CheckboxField isSelected={onlyWithApplicants} onChange={setOnlyWithApplicants}>
                    {JOBS_COPY.recruiterTracking.onlyWithApplicantsLabel}
                  </CheckboxField>
                </div>
              </div>
            </Card>

            <Card
              title={JOBS_COPY.recruiterTracking.listCardTitle}
              subtitle={JOBS_COPY.recruiterTracking.listCardSubtitle}
            >
              {filteredRows.length === 0 ? (
                <p className="text-sm text-[#475569]">
                  {jobs.length === 0
                    ? JOBS_COPY.recruiterJobs.emptyJobs
                    : JOBS_COPY.recruiterTracking.emptyJobsMessage}
                </p>
              ) : (
                <div className="space-y-4">
                  {filteredRows.map(({ job, totalApplied, stageCounts, recentApplicants }) => (
                    <div
                      key={job.id}
                      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold text-[#0F172A]">{job.title}</h3>
                            <Badge tone={jobStatusTone(job.status)}>{job.status}</Badge>
                            <Badge tone={totalApplied > 0 ? 'navy' : 'neutral'}>
                              {totalApplied} {JOBS_COPY.recruiterTracking.applicantsAppliedLabel}
                            </Badge>
                          </div>
                          <p className="text-xs text-[#475569]">
                            {job.rankName} • {job.vesselTypeName} • {job.location} • Join:{' '}
                            {job.joinDate} ({job.durationMonths}m)
                          </p>
                          <p className="text-xs font-medium text-[#0F172A]">
                            {formatJobSalaryRange(job.salaryMinPaise, job.salaryMaxPaise)}
                          </p>
                        </div>

                        <Link
                          href={`/recruiter/jobs/${job.id}/applications`}
                          className="inline-flex h-9 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#133B6A]"
                        >
                          {JOBS_COPY.recruiterTracking.openPipelineCta} ({totalApplied})
                        </Link>
                      </div>

                      {totalApplied === 0 ? (
                        <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-[#64748B]">
                          {JOBS_COPY.recruiterTracking.noApplicantsYet}
                        </p>
                      ) : (
                        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                          <div className="flex flex-wrap gap-2 text-xs">
                            <Badge tone={stageCounts.NEW > 0 ? 'amber' : 'neutral'}>
                              New: {stageCounts.NEW}
                            </Badge>
                            <Badge tone="neutral">Viewed: {stageCounts.VIEWED}</Badge>
                            <Badge tone="navy">Shortlisted: {stageCounts.SHORTLISTED}</Badge>
                            <Badge tone="navy">Interview: {stageCounts.INTERVIEW}</Badge>
                            <Badge tone="navy">Offered: {stageCounts.OFFERED}</Badge>
                            <Badge tone={stageCounts.HIRED > 0 ? 'success' : 'neutral'}>
                              Hired: {stageCounts.HIRED}
                            </Badge>
                            <Badge tone={stageCounts.REJECTED > 0 ? 'danger' : 'neutral'}>
                              Rejected: {stageCounts.REJECTED}
                            </Badge>
                          </div>

                          {recentApplicants.length > 0 ? (
                            <p className="text-xs text-[#475569]">
                              <span className="font-medium text-[#0F172A]">
                                {JOBS_COPY.recruiterTracking.recentApplicantsPrefix}
                              </span>{' '}
                              {recentApplicants
                                .map((app) => `${app.applicant.fullName} (${app.recruiterStage})`)
                                .join(', ')}
                            </p>
                          ) : null}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
