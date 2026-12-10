'use client';

import Link from 'next/link';
import { type FormEvent, useEffect, useState } from 'react';
import type { AuthUser, JobItem } from '@maritime/contracts';
import { AlertBanner, Badge, Button, Card, CheckboxField } from '@maritime/ui';
import { JOBS_COPY } from '../../copy/jobs';
import {
  createBrowserApiClient,
  ensureCsrfCookie,
  formatApiErrorMessage,
} from '../../lib/auth-client';
import { formatJobSalaryRange } from '../../lib/jobs-helpers';
import { ApplicantHeader } from '../profile/applicant-header';
import { ApplicantSidebar } from '../profile/applicant-sidebar';
import { MaritimePageBanner } from '../profile/maritime-page-banner';

export function JobDetailView({ jobId }: { jobId: string }) {
  const [job, setJob] = useState<JobItem | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [hasProfile, setHasProfile] = useState<boolean>(false);
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isApplying, setIsApplying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [appliedSuccess, setAppliedSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    const client = createBrowserApiClient();
    Promise.all([
      client.getPublicJobDetail(jobId),
      client.getMe().catch(() => null),
      client.getMyProfile().catch(() => null),
    ])
      .then(([jobRes, meRes, profileRes]) => {
        if (!active) return;
        setJob(jobRes.data);
        setSelectedDocs(jobRes.data.requiredDocuments);
        setUser(meRes ? meRes.data.user : null);
        setHasProfile(Boolean(profileRes?.data.profile));
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(formatApiErrorMessage(error));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [jobId]);

  function toggleDocument(docName: string, checked: boolean): void {
    setSelectedDocs((prev) =>
      checked ? [...new Set([...prev, docName])] : prev.filter((item) => item !== docName),
    );
  }

  async function handleOneTapApply(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setIsApplying(true);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      await client.applyToJob(jobId, { attachedDocumentLabels: selectedDocs });
      setAppliedSuccess(true);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsApplying(false);
    }
  }

  return (
    <div className="maritime-page-bg min-h-screen">
      <ApplicantHeader activePath="/jobs" />

      <main className="portal-main relative mx-auto max-w-6xl px-6 py-8">
        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <ApplicantSidebar active={null} />

          <div className="space-y-6">
            <MaritimePageBanner
              eyebrow="Vacancy detail"
              title={job ? job.title : 'Verified Vacancy Detail'}
              subtitle={
                job
                  ? `${job.companyName} • ${job.location} • ${job.rankName}`
                  : 'Review full contract terms and apply in one tap with your saved profile.'
              }
            />
            <div>
              <Link href="/jobs" className="text-xs font-semibold text-[#0B2545] hover:underline">
                &larr; {JOBS_COPY.detail.backToSearch}
              </Link>
            </div>

            {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}

            {isLoading ? (
              <Card title="...">
                <p className="text-sm text-[#64748B]">Loading job details...</p>
              </Card>
            ) : !job ? (
              <Card title="Job not found">
                <p className="text-sm text-[#475569]">This job is unavailable or no longer open.</p>
              </Card>
            ) : (
              <>
                <Card
                  title={job.title}
                  subtitle={`${job.companyName} • ${job.departmentName}`}
                  actions={<Badge tone="success">{job.status}</Badge>}
                >
                  <div className="space-y-4 text-sm text-[#334155]">
                    <dl className="grid gap-3 md:grid-cols-2">
                      <div>
                        <dt className="text-xs text-[#64748B]">{JOBS_COPY.detail.locationLabel}</dt>
                        <dd className="font-medium text-[#0F172A]">{job.location}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#64748B]">{JOBS_COPY.detail.salaryLabel}</dt>
                        <dd className="font-semibold text-[#0F172A]">
                          {formatJobSalaryRange(job.salaryMinPaise, job.salaryMaxPaise)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#64748B]">{JOBS_COPY.detail.joinDateLabel}</dt>
                        <dd className="font-medium text-[#0F172A]">{job.joinDate}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#64748B]">{JOBS_COPY.detail.durationLabel}</dt>
                        <dd className="font-medium text-[#0F172A]">{job.durationMonths} months</dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap gap-2 text-xs">
                      <Badge tone="navy">{job.rankName}</Badge>
                      <Badge tone="neutral">{job.vesselTypeName}</Badge>
                    </div>

                    {job.description ? (
                      <p className="whitespace-pre-line border-t border-slate-200 pt-3 text-sm text-[#334155]">
                        {job.description}
                      </p>
                    ) : null}
                  </div>
                </Card>

                <Card
                  title={JOBS_COPY.detail.oneTapTitle}
                  subtitle={JOBS_COPY.detail.oneTapSubtitle}
                >
                  {appliedSuccess ? (
                    <div className="space-y-4">
                      <AlertBanner tone="success">{JOBS_COPY.detail.appliedSuccess}</AlertBanner>
                      <Link
                        href="/applications"
                        className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white hover:bg-[#133B6A]"
                      >
                        {JOBS_COPY.detail.viewTrackerButton}
                      </Link>
                    </div>
                  ) : !user || user.role !== 'APPLICANT' ? (
                    <div className="space-y-3">
                      <p className="text-sm text-[#475569]">{JOBS_COPY.detail.signInPrompt}</p>
                      <Link
                        href="/login"
                        className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white hover:bg-[#133B6A]"
                      >
                        {JOBS_COPY.detail.signInButton}
                      </Link>
                    </div>
                  ) : !hasProfile ? (
                    <div className="space-y-3">
                      <p className="text-sm text-[#475569]">
                        {JOBS_COPY.detail.profileRequiredPrompt}
                      </p>
                      <Link
                        href="/profile"
                        className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white hover:bg-[#133B6A]"
                      >
                        {JOBS_COPY.detail.completeProfileButton}
                      </Link>
                    </div>
                  ) : (
                    <form
                      onSubmit={(event) => {
                        void handleOneTapApply(event);
                      }}
                      className="space-y-4"
                    >
                      <div>
                        <h3 className="text-sm font-semibold text-[#0F172A]">
                          {JOBS_COPY.detail.requiredDocsTitle}
                        </h3>
                        <p className="mt-1 text-xs text-[#64748B]">
                          {JOBS_COPY.detail.requiredDocsHint}
                        </p>
                        <div className="mt-3 grid gap-2 md:grid-cols-2">
                          {job.requiredDocuments.map((docName) => (
                            <CheckboxField
                              key={docName}
                              isSelected={selectedDocs.includes(docName)}
                              onChange={(checked) => toggleDocument(docName, checked)}
                            >
                              {docName}
                            </CheckboxField>
                          ))}
                        </div>
                      </div>

                      <Button type="submit" isDisabled={isApplying}>
                        {isApplying
                          ? JOBS_COPY.detail.applyingButton
                          : JOBS_COPY.detail.applyButton}
                      </Button>
                    </form>
                  )}
                </Card>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
