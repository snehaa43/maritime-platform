'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import {
  ApiClientError,
  type AuthUser,
  type JobItem,
  type ProfileLookupsEnvelope,
} from '@maritime/contracts';
import { AlertBanner, Badge, Button, Card, SelectField, TextField } from '@maritime/ui';
import { JOBS_COPY } from '../../copy/jobs';
import { createBrowserApiClient, formatApiErrorMessage } from '../../lib/auth-client';
import {
  type CvJobMatchSummary,
  deriveCvJobMatchFilters,
  formatJobSalaryRange,
  jobStatusTone,
  parseRupeesToPaise,
} from '../../lib/jobs-helpers';
import { ApplicantHeader } from '../profile/applicant-header';
import { ApplicantSidebar } from '../profile/applicant-sidebar';
import { MaritimePageBanner } from '../profile/maritime-page-banner';

export function JobSearchBoard() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search') ?? '';
  const isMatchedMode = searchParams.get('matched') === '1';

  const [lookups, setLookups] = useState<ProfileLookupsEnvelope['data'] | null>(null);
  const [viewer, setViewer] = useState<AuthUser | null>(null);
  const [cvMatch, setCvMatch] = useState<CvJobMatchSummary | null>(null);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [search, setSearch] = useState(initialSearch);
  const [rankId, setRankId] = useState('');
  const [vesselTypeId, setVesselTypeId] = useState('');
  const [location, setLocation] = useState('');
  const [minSalaryRupees, setMinSalaryRupees] = useState('');
  const [maxDurationMonths, setMaxDurationMonths] = useState('');
  const [joinFrom, setJoinFrom] = useState('');
  const [joinTo, setJoinTo] = useState('');

  async function runSearch(targetPage: number, overrideReset = false): Promise<void> {
    if (isMatchedMode && (!viewer || viewer.role !== 'APPLICANT' || !cvMatch?.hasCriteria)) {
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);
    try {
      const client = createBrowserApiClient();
      const baseMatchFilters = isMatchedMode && cvMatch ? cvMatch.filters : {};
      const filters = overrideReset
        ? { page: 1, limit: 12, ...baseMatchFilters }
        : {
            page: targetPage,
            limit: 12,
            search: search.trim() || undefined,
            rankId: isMatchedMode ? baseMatchFilters.rankId : rankId || undefined,
            departmentId: isMatchedMode ? baseMatchFilters.departmentId : undefined,
            vesselTypeIds: isMatchedMode ? baseMatchFilters.vesselTypeIds : undefined,
            vesselTypeId: vesselTypeId || undefined,
            location: location.trim() || undefined,
            minSalaryPaise: parseRupeesToPaise(minSalaryRupees),
            maxDurationMonths: maxDurationMonths.trim() ? Number(maxDurationMonths) : undefined,
            joinFrom: joinFrom || undefined,
            joinTo: joinTo || undefined,
          };
      const res = await client.searchJobs(filters);
      setJobs(res.data.items);
      setPage(res.data.pagination.page);
      setTotalPages(res.data.pagination.totalPages);
      setTotal(res.data.pagination.total);
    } catch (error) {
      setErrorMessage(formatApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const client = createBrowserApiClient();

    async function load(): Promise<void> {
      setIsLoading(true);
      setErrorMessage(null);
      setViewer(null);
      setCvMatch(null);
      setRankId('');
      setVesselTypeId('');

      if (!isMatchedMode) {
        const [lookupRes, jobsRes] = await Promise.all([
          client.getProfileOptions(),
          client.searchJobs({ page: 1, limit: 12, search: initialSearch.trim() || undefined }),
        ]);
        if (!active) return;
        setLookups(lookupRes.data);
        setJobs(jobsRes.data.items);
        setPage(jobsRes.data.pagination.page);
        setTotalPages(jobsRes.data.pagination.totalPages);
        setTotal(jobsRes.data.pagination.total);
        return;
      }

      const [lookupRes, meRes] = await Promise.all([
        client.getProfileOptions(),
        client.getMe().catch((err: unknown) => {
          if (err instanceof ApiClientError && (err.statusCode === 401 || err.statusCode === 403)) {
            return null;
          }
          throw err;
        }),
      ]);
      if (!active) return;
      setLookups(lookupRes.data);

      if (!meRes) {
        setJobs([]);
        setTotal(0);
        setTotalPages(1);
        return;
      }

      const currentUser = meRes.data.user;
      setViewer(currentUser);
      if (currentUser.role !== 'APPLICANT') {
        setJobs([]);
        setTotal(0);
        setTotalPages(1);
        return;
      }

      const profileRes = await client.getMyProfile();
      if (!active) return;
      const summary = deriveCvJobMatchFilters(profileRes.data.profile);
      setCvMatch(summary);

      if (!summary.hasCriteria) {
        setJobs([]);
        setTotal(0);
        setTotalPages(1);
        return;
      }

      const jobsRes = await client.searchJobs({
        page: 1,
        limit: 12,
        ...summary.filters,
        search: initialSearch.trim() || undefined,
      });
      if (!active) return;
      setJobs(jobsRes.data.items);
      setPage(jobsRes.data.pagination.page);
      setTotalPages(jobsRes.data.pagination.totalPages);
      setTotal(jobsRes.data.pagination.total);
    }

    load()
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
  }, [initialSearch, isMatchedMode]);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void runSearch(1);
  }

  function handleReset(): void {
    setSearch('');
    setRankId('');
    setVesselTypeId('');
    setLocation('');
    setMinSalaryRupees('');
    setMaxDurationMonths('');
    setJoinFrom('');
    setJoinTo('');
    void runSearch(1, true);
  }

  const matchedBlockedState =
    isMatchedMode && !isLoading
      ? !viewer
        ? 'UNAUTHENTICATED'
        : viewer.role !== 'APPLICANT'
          ? 'NON_APPLICANT'
          : !cvMatch?.hasCriteria
            ? 'INCOMPLETE_CV'
            : null
      : null;

  const filtersCard = !matchedBlockedState ? (
    <Card
      title="Search filters"
      subtitle={
        isMatchedMode
          ? 'Narrow down your CV-matched vacancies by port, salary, or joining window.'
          : 'Refine by rank, vessel, location, and joining window.'
      }
      className="border-[#B5CEE6] bg-[linear-gradient(180deg,#DCEAF7_0%,#CEE1F3_58%,#C3D9EE_100%)] shadow-[0_1px_3px_rgba(11,37,69,0.06),0_10px_24px_-14px_rgba(11,37,69,0.18)] [&>header]:border-[#AFC9E2] [&>header_p]:text-[#426182]"
    >
      <form onSubmit={handleSubmit} className="grid gap-4">
        <TextField
          label="Keyword"
          name="search"
          placeholder={JOBS_COPY.search.searchPlaceholder}
          value={search}
          onChange={setSearch}
        />
        {!isMatchedMode ? (
          <SelectField
            label={JOBS_COPY.search.rankLabel}
            name="rankId"
            value={rankId}
            onChange={setRankId}
            options={[
              { value: '', label: JOBS_COPY.search.allRanksOption },
              ...(lookups?.ranks ?? []).map((rank) => ({
                value: rank.id,
                label: rank.name,
              })),
            ]}
          />
        ) : null}
        {!isMatchedMode ? (
          <SelectField
            label={JOBS_COPY.search.vesselTypeLabel}
            name="vesselTypeId"
            value={vesselTypeId}
            onChange={setVesselTypeId}
            options={[
              { value: '', label: JOBS_COPY.search.allVesselTypesOption },
              ...(lookups?.vesselTypes ?? []).map((vt) => ({
                value: vt.id,
                label: vt.name,
              })),
            ]}
          />
        ) : null}
        <TextField
          label={JOBS_COPY.search.locationLabel}
          name="location"
          placeholder={JOBS_COPY.search.locationPlaceholder}
          value={location}
          onChange={setLocation}
        />
        <TextField
          label={JOBS_COPY.search.minSalaryLabel}
          name="minSalaryRupees"
          type="number"
          placeholder="400000"
          value={minSalaryRupees}
          onChange={setMinSalaryRupees}
        />
        <TextField
          label={JOBS_COPY.search.maxDurationLabel}
          name="maxDurationMonths"
          type="number"
          placeholder="6"
          value={maxDurationMonths}
          onChange={setMaxDurationMonths}
        />
        <TextField
          label={JOBS_COPY.search.joinFromLabel}
          name="joinFrom"
          type="date"
          value={joinFrom}
          onChange={setJoinFrom}
        />
        <TextField
          label={JOBS_COPY.search.joinToLabel}
          name="joinTo"
          type="date"
          value={joinTo}
          onChange={setJoinTo}
        />
        <div className="flex flex-col gap-2 pt-1">
          <Button type="submit" className="w-full">
            {JOBS_COPY.search.applyFiltersButton}
          </Button>
          <Button type="button" variant="secondary" className="w-full" onPress={handleReset}>
            {JOBS_COPY.search.clearFiltersButton}
          </Button>
        </div>
      </form>
    </Card>
  ) : null;

  const boardContent = (
    <div className="space-y-6">
      <MaritimePageBanner
        size={isMatchedMode ? 'sidebar' : 'wide'}
        eyebrow={isMatchedMode ? JOBS_COPY.matched.eyebrow : JOBS_COPY.search.eyebrow}
        title={isMatchedMode ? JOBS_COPY.matched.title : JOBS_COPY.search.title}
        subtitle={isMatchedMode ? JOBS_COPY.matched.subtitle : JOBS_COPY.search.subtitle}
      >
        {isMatchedMode ? (
          <Link
            href="/jobs"
            className="inline-flex h-8 items-center rounded-full border border-[#0B2545]/20 bg-white/90 px-3.5 text-xs font-semibold text-[#0B2545] transition-colors hover:bg-white"
          >
            {JOBS_COPY.matched.viewAllLink}
          </Link>
        ) : (
          <Link
            href="/jobs?matched=1"
            className="inline-flex h-8 items-center rounded-full border border-[#0B2545]/20 bg-white/90 px-3.5 text-xs font-semibold text-[#0B2545] transition-colors hover:bg-white"
          >
            {JOBS_COPY.search.viewMatchedLink}
          </Link>
        )}
      </MaritimePageBanner>

      {isMatchedMode && cvMatch?.hasCriteria ? (
        <Card
          title={JOBS_COPY.matched.criteriaCardTitle}
          subtitle={JOBS_COPY.matched.criteriaCardSubtitle}
          actions={
            <Link
              href="/profile"
              className="inline-flex h-9 items-center rounded-lg border border-[#CBD5E1] bg-slate-50 px-3 text-xs font-semibold text-[#0B2545] hover:bg-slate-100"
            >
              {JOBS_COPY.matched.editCvLink}
            </Link>
          }
        >
          <div className="flex flex-wrap gap-2">
            {cvMatch.criteriaLabels.map((label) => (
              <Badge key={label} tone="navy">
                {label}
              </Badge>
            ))}
          </div>
        </Card>
      ) : null}

      {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}

      {isLoading ? (
        <Card title="...">
          <p className="text-sm text-[#64748B]">Loading open verified positions...</p>
        </Card>
      ) : matchedBlockedState === 'UNAUTHENTICATED' ? (
        <Card title={JOBS_COPY.matched.signInRequiredTitle}>
          <div className="space-y-4">
            <p className="text-sm text-[#475569]">{JOBS_COPY.matched.signInRequiredMessage}</p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white hover:bg-[#133B6A]"
              >
                {JOBS_COPY.detail.signInButton}
              </Link>
              <Link
                href="/jobs"
                className="inline-flex h-10 items-center rounded-lg border border-[#CBD5E1] bg-slate-50 px-4 text-xs font-semibold text-[#0B2545] hover:bg-slate-100"
              >
                {JOBS_COPY.matched.viewAllLink}
              </Link>
            </div>
          </div>
        </Card>
      ) : matchedBlockedState === 'NON_APPLICANT' ? (
        <Card title={JOBS_COPY.matched.applicantOnlyTitle}>
          <div className="space-y-4">
            <p className="text-sm text-[#475569]">{JOBS_COPY.matched.applicantOnlyMessage}</p>
            <Link
              href="/jobs"
              className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white hover:bg-[#133B6A]"
            >
              {JOBS_COPY.matched.viewAllLink}
            </Link>
          </div>
        </Card>
      ) : matchedBlockedState === 'INCOMPLETE_CV' ? (
        <Card title={JOBS_COPY.matched.incompleteCvTitle}>
          <div className="space-y-4">
            <p className="text-sm text-[#475569]">{JOBS_COPY.matched.incompleteCvMessage}</p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/profile"
                className="inline-flex h-10 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white hover:bg-[#133B6A]"
              >
                {JOBS_COPY.detail.completeProfileButton}
              </Link>
              <Link
                href="/jobs"
                className="inline-flex h-10 items-center rounded-lg border border-[#CBD5E1] bg-slate-50 px-4 text-xs font-semibold text-[#0B2545] hover:bg-slate-100"
              >
                {JOBS_COPY.matched.viewAllLink}
              </Link>
            </div>
          </div>
        </Card>
      ) : jobs.length === 0 ? (
        <Card title={JOBS_COPY.search.emptyTitle}>
          <div className="space-y-4">
            <p className="text-sm text-[#475569]">
              {isMatchedMode
                ? JOBS_COPY.matched.emptyMatchedMessage
                : JOBS_COPY.search.emptyMessage}
            </p>
            {isMatchedMode ? (
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/profile"
                  className="inline-flex h-9 items-center rounded-lg border border-[#CBD5E1] bg-slate-50 px-4 text-xs font-semibold text-[#0B2545] hover:bg-slate-100"
                >
                  {JOBS_COPY.matched.editCvLink}
                </Link>
                <Link
                  href="/jobs"
                  className="inline-flex h-9 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white hover:bg-[#133B6A]"
                >
                  {JOBS_COPY.matched.viewAllLink}
                </Link>
              </div>
            ) : null}
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <p className="text-xs font-medium text-[#64748B]">
            Showing {jobs.length} of {total} verified open positions (Page {page} of {totalPages})
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {jobs.map((job) => (
              <Card
                key={job.id}
                title={job.title}
                subtitle={`${job.companyName} • ${job.location}`}
                actions={<Badge tone={jobStatusTone(job.status)}>{job.status}</Badge>}
              >
                <div className="space-y-3 text-sm text-[#334155]">
                  <div className="flex flex-wrap gap-2 text-xs">
                    <Badge tone="navy">{job.rankName}</Badge>
                    <Badge tone="neutral">{job.vesselTypeName}</Badge>
                    <Badge tone="neutral">{job.durationMonths} months</Badge>
                  </div>
                  <p className="font-semibold text-[#0F172A]">
                    {formatJobSalaryRange(job.salaryMinPaise, job.salaryMaxPaise)}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Join date: {job.joinDate} • Required docs: {job.requiredDocuments.join(', ')}
                  </p>
                  <div>
                    <Link
                      href={`/jobs/${job.id}`}
                      className="inline-flex h-9 items-center rounded-lg bg-[#0B2545] px-4 text-xs font-semibold text-white hover:bg-[#133B6A]"
                    >
                      {JOBS_COPY.search.viewAndApplyCta}
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {totalPages > 1 ? (
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="secondary"
                isDisabled={page <= 1}
                onPress={() => {
                  void runSearch(page - 1);
                }}
              >
                {JOBS_COPY.search.previousPage}
              </Button>
              <span className="text-xs text-[#64748B]">
                Page {page} / {totalPages}
              </span>
              <Button
                variant="secondary"
                isDisabled={page >= totalPages}
                onPress={() => {
                  void runSearch(page + 1);
                }}
              >
                {JOBS_COPY.search.nextPage}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );

  return (
    <div className="maritime-page-bg min-h-screen">
      <ApplicantHeader activePath={isMatchedMode ? '/profile' : '/jobs'} />

      <main className="portal-main relative mx-auto max-w-6xl px-6 py-8">
        {isMatchedMode ? (
          <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
            <div className="space-y-6 self-start lg:sticky lg:top-6">
              <ApplicantSidebar active="matched-vacancies" />
              {filtersCard}
            </div>
            {boardContent}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
            <aside className="self-start lg:sticky lg:top-6">{filtersCard}</aside>
            {boardContent}
          </div>
        )}
      </main>
    </div>
  );
}
