'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ProfileSummaryData } from '@maritime/contracts';
import { AlertBanner, Badge, Button, Card } from '@maritime/ui';
import { PROFILE_COPY } from '../../copy/profile';
import {
  createBrowserApiClient,
  fetchWithSessionRefresh,
  formatApiErrorMessage,
} from '../../lib/auth-client';
import { formatSalaryDisplay } from '../../lib/profile-helpers';
import { ApplicantHeader } from './applicant-header';
import { ApplicantSidebar } from './applicant-sidebar';
import { MaritimePageBanner } from './maritime-page-banner';

export function ProfileSummaryView() {
  const [isLoading, setIsLoading] = useState(true);
  const [summary, setSummary] = useState<ProfileSummaryData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const client = createBrowserApiClient();
        const res = await client.getMyProfileSummary();
        if (!cancelled) {
          setSummary(res.data);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(formatApiErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleExportPdf(): Promise<void> {
    setErrorMessage(null);
    setIsExporting(true);
    try {
      const client = createBrowserApiClient();
      const response = await fetchWithSessionRefresh(client.getProfileSummaryPdfUrl(), {
        method: 'GET',
      });
      if (!response.ok) {
        throw new Error(PROFILE_COPY.summary.pdfError);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'maritime-profile-summary.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="maritime-page-bg min-h-screen">
      <ApplicantHeader activePath="/profile/summary" />

      <main className="portal-main relative mx-auto max-w-6xl px-6 py-8">
        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <div className="print:hidden">
            <ApplicantSidebar active="summary-pdf" />
          </div>

          <div className="space-y-6">
            <MaritimePageBanner
              className="print:hidden"
              eyebrow="Seafarer workspace"
              title={PROFILE_COPY.summary.cardTitle}
              subtitle={PROFILE_COPY.summary.subtitle}
            />
            {isLoading ? (
              <Card title={PROFILE_COPY.summary.cardTitle}>
                <p className="text-sm text-[#64748B]">...</p>
              </Card>
            ) : !summary ? (
              <Card title={PROFILE_COPY.summary.missingProfileTitle}>
                <div className="space-y-4">
                  {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}
                  <p className="text-sm text-[#475569]">
                    {PROFILE_COPY.summary.missingProfileMessage}
                  </p>
                  <Link
                    href="/profile"
                    className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-sm font-semibold text-white"
                  >
                    {PROFILE_COPY.summary.editProfileLink}
                  </Link>
                </div>
              </Card>
            ) : (
              <div className="space-y-6">
                <Card
                  title={summary.whoTheyAre.fullName}
                  subtitle={summary.whoTheyAre.headline ?? PROFILE_COPY.summary.subtitle}
                  actions={
                    <div className="flex flex-wrap gap-2 print:hidden">
                      <Link
                        href="/profile"
                        className="inline-flex h-10 items-center rounded-lg border border-[#CBD5E1] bg-slate-50 px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
                      >
                        {PROFILE_COPY.summary.editProfileLink}
                      </Link>
                      <Button
                        type="button"
                        size="md"
                        variant="secondary"
                        onPress={() => window.print()}
                      >
                        {PROFILE_COPY.summary.printButton}
                      </Button>
                      <Button
                        type="button"
                        size="md"
                        isLoading={isExporting}
                        onPress={() => {
                          void handleExportPdf();
                        }}
                      >
                        {isExporting
                          ? PROFILE_COPY.summary.exportingPdfButton
                          : PROFILE_COPY.summary.exportPdfButton}
                      </Button>
                    </div>
                  }
                >
                  {errorMessage ? (
                    <AlertBanner tone="error" className="mb-4">
                      {errorMessage}
                    </AlertBanner>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={summary.whoTheyAre.isStudent ? 'amber' : 'navy'}>
                      {summary.whoTheyAre.isStudent
                        ? PROFILE_COPY.summary.studentBadge
                        : PROFILE_COPY.summary.seafarerBadge}
                    </Badge>
                    <Badge tone="neutral">{PROFILE_COPY.summary.contactNote}</Badge>
                  </div>
                </Card>

                <div className="grid gap-6 md:grid-cols-2">
                  <Card title={PROFILE_COPY.summary.whoTitle}>
                    <dl className="space-y-2 text-xs">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">Nationality</dt>
                        <dd className="font-medium text-[#0F172A]">
                          {summary.whoTheyAre.nationality}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">Date of birth</dt>
                        <dd className="font-medium text-[#0F172A]">
                          {summary.whoTheyAre.dateOfBirth ?? 'Not specified'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">Location</dt>
                        <dd className="font-medium text-[#0F172A]">
                          {summary.whoTheyAre.location ?? 'Not specified'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">Languages</dt>
                        <dd className="font-medium text-[#0F172A]">
                          {summary.whoTheyAre.languages.join(', ')}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">Email</dt>
                        <dd className="font-medium text-[#0F172A]">
                          {summary.whoTheyAre.contactEmail ?? 'Not set'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">Phone</dt>
                        <dd className="font-medium text-[#0F172A]">
                          {summary.whoTheyAre.contactPhone ?? 'Not set'}
                        </dd>
                      </div>
                    </dl>
                  </Card>

                  <Card title={PROFILE_COPY.summary.whatTitle}>
                    {summary.whoTheyAre.isStudent ? (
                      <dl className="space-y-2 text-xs">
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B]">Institute</dt>
                          <dd className="font-medium text-[#0F172A]">
                            {summary.whatTheyDo.instituteName ?? 'Not set'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B]">Course</dt>
                          <dd className="font-medium text-[#0F172A]">
                            {summary.whatTheyDo.courseName ?? 'Not set'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B]">Expected graduation</dt>
                          <dd className="font-medium text-[#0F172A]">
                            {summary.whatTheyDo.expectedGraduationDate ?? 'Not set'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B]">Availability</dt>
                          <dd className="font-medium text-[#0F172A]">
                            {summary.whatTheyDo.availabilityDate ?? 'Not set'}
                          </dd>
                        </div>
                      </dl>
                    ) : (
                      <dl className="space-y-2 text-xs">
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B]">Department</dt>
                          <dd className="font-medium text-[#0F172A]">
                            {summary.whatTheyDo.departmentName ?? 'Not specified'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B]">Rank</dt>
                          <dd className="font-medium text-[#0F172A]">
                            {summary.whatTheyDo.rankName ?? 'Not specified'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B]">Vessel types</dt>
                          <dd className="text-right font-medium text-[#0F172A]">
                            {summary.whatTheyDo.vesselTypes.length > 0
                              ? summary.whatTheyDo.vesselTypes.join(', ')
                              : 'Not specified'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B]">Experience</dt>
                          <dd className="font-medium text-[#0F172A]">
                            {summary.whatTheyDo.yearsOfExperience !== null
                              ? `${summary.whatTheyDo.yearsOfExperience} years`
                              : 'Not specified'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B]">Availability</dt>
                          <dd className="font-medium text-[#0F172A]">
                            {summary.whatTheyDo.availabilityDate ?? 'Not specified'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#64748B]">Expected salary</dt>
                          <dd className="font-medium text-[#0F172A]">
                            {formatSalaryDisplay(
                              summary.whatTheyDo.expectedSalaryPaise,
                              summary.whatTheyDo.expectedSalaryPeriod,
                            )}
                          </dd>
                        </div>
                      </dl>
                    )}
                  </Card>
                </div>

                <Card title={PROFILE_COPY.summary.seaServiceTitle}>
                  {summary.seaServices.length === 0 ? (
                    <p className="text-xs text-[#64748B]">{PROFILE_COPY.summary.noSeaServices}</p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {summary.seaServices.map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-2 last:border-b-0 last:pb-0"
                        >
                          <div>
                            <p className="font-semibold text-[#0F172A]">
                              {item.vesselName} — {item.rankName}
                            </p>
                            <p className="text-[#475569]">
                              {item.vesselTypeName} · {item.companyName}
                            </p>
                          </div>
                          <span className="font-medium text-[#475569]">
                            {item.fromDate} – {item.toDate ?? 'Present'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                <Card title={PROFILE_COPY.summary.appliedTitle}>
                  {summary.whereTheyApplied.length === 0 ? (
                    <p className="text-xs text-[#64748B]">{PROFILE_COPY.summary.appliedEmpty}</p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {summary.whereTheyApplied.map((app) => (
                        <li
                          key={app.applicationId}
                          className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                        >
                          <span>
                            {app.jobTitle} — {app.companyName}
                          </span>
                          <Badge tone="navy">{app.status}</Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
