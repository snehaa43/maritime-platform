'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ApplicantApplicationItem, AuthUser, JobItem } from '@maritime/contracts';
import { Card } from '@maritime/ui';
import { PROFILE_COPY } from '../../copy/profile';
import { createBrowserApiClient } from '../../lib/auth-client';
import { deriveCvJobMatchFilters } from '../../lib/jobs-helpers';
import { ApplicantDashboardSection } from './applicant-dashboard-section';
import { ApplicantHeader } from './applicant-header';
import { ApplicantSidebar } from './applicant-sidebar';
import { MaritimePageBanner } from './maritime-page-banner';

export function ApplicantDashboardView() {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [applications, setApplications] = useState<ApplicantApplicationItem[]>([]);
  const [vacancies, setVacancies] = useState<JobItem[]>([]);
  const [totalOpenVacancies, setTotalOpenVacancies] = useState(0);
  const [seaContractsCount, setSeaContractsCount] = useState(0);
  const [hasCvMatchCriteria, setHasCvMatchCriteria] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const client = createBrowserApiClient();
        const me = await client.getMe();
        if (cancelled) return;
        setUser(me.data.user);

        if (me.data.user.role === 'APPLICANT') {
          const profRes = await client.getMyProfile();
          if (cancelled) return;

          const profile = profRes.data.profile;
          setSeaContractsCount(profile ? profile.seaServices.length : 0);

          const matchSummary = deriveCvJobMatchFilters(profile);
          setHasCvMatchCriteria(matchSummary.hasCriteria);

          const [appsRes, jobsRes] = await Promise.allSettled([
            client.listMyApplications(),
            client.searchJobs({ page: 1, limit: 8, ...matchSummary.filters }),
          ]);
          if (cancelled) return;

          if (appsRes.status === 'fulfilled') {
            setApplications(appsRes.value.data);
          }

          if (jobsRes.status === 'fulfilled') {
            if (jobsRes.value.data.items.length > 0 || !matchSummary.hasCriteria) {
              setVacancies(jobsRes.value.data.items);
              setTotalOpenVacancies(jobsRes.value.data.pagination.total);
            } else {
              const fallbackRes = await client.searchJobs({ page: 1, limit: 8 }).catch(() => null);
              if (!cancelled && fallbackRes) {
                setVacancies(fallbackRes.data.items);
                setTotalOpenVacancies(fallbackRes.data.pagination.total);
              }
            }
          }
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="maritime-page-bg flex min-h-screen flex-col lg:min-h-[100dvh]">
        <ApplicantHeader activePath="/profile/dashboard" />
        <main className="portal-main relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-8">
          <div className="grid flex-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
            <ApplicantSidebar active="dashboard" />
            <Card title={PROFILE_COPY.dashboard.heading} className="self-start">
              <p className="text-sm text-[#64748B]">Loading dashboard...</p>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="maritime-page-bg min-h-screen">
        <ApplicantHeader activePath="/profile/dashboard" />
        <main className="portal-main relative mx-auto max-w-xl px-6 py-10">
          <Card title={PROFILE_COPY.authRequired.title}>
            <div className="space-y-4">
              <p className="text-sm text-[#475569]">{PROFILE_COPY.authRequired.message}</p>
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0B2545] px-4 text-sm font-semibold text-white"
              >
                {PROFILE_COPY.authRequired.signInCta}
              </Link>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  if (user.role !== 'APPLICANT') {
    return (
      <div className="maritime-page-bg min-h-screen">
        <ApplicantHeader activePath="/profile/dashboard" />
        <main className="portal-main relative mx-auto max-w-xl px-6 py-10">
          <Card title={PROFILE_COPY.roleRestricted.title}>
            <div className="space-y-4">
              <p className="text-sm text-[#475569]">{PROFILE_COPY.roleRestricted.message}</p>
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0B2545] px-4 text-sm font-semibold text-white"
              >
                {PROFILE_COPY.roleRestricted.backToAccount}
              </Link>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="maritime-page-bg flex min-h-screen flex-col lg:min-h-[100dvh]">
      <ApplicantHeader activePath="/profile/dashboard" />

      <main className="portal-main relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-8">
        <div className="grid flex-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
          <ApplicantSidebar active="dashboard" />

          <div className="flex min-w-0 flex-col gap-4 lg:h-full lg:min-h-0">
            <MaritimePageBanner
              size="compact"
              className="shrink-0"
              eyebrow="Seafarer workspace"
              title={PROFILE_COPY.dashboard.heading}
              subtitle={PROFILE_COPY.dashboard.bannerSubtitle}
            />

            <ApplicantDashboardSection
              applications={applications}
              vacancies={vacancies}
              totalOpenVacancies={totalOpenVacancies}
              seaContractsCount={seaContractsCount}
              hasCvMatchCriteria={hasCvMatchCriteria}
              showHeading={false}
              fillHeight
            />
          </div>
        </div>
      </main>
    </div>
  );
}
