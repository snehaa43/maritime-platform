'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import type { JobItem, ProfileLookupsEnvelope } from '@maritime/contracts';
import { AlertBanner, Badge, Button, Card, SelectField, TextField } from '@maritime/ui';
import { JOBS_COPY } from '../../copy/jobs';
import { createBrowserApiClient, formatApiErrorMessage } from '../../lib/auth-client';
import { formatJobSalaryRange, jobStatusTone, parseRupeesToPaise } from '../../lib/jobs-helpers';
import { ApplicantHeader } from '../profile/applicant-header';

export function JobSearchBoard() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search') ?? '';

  const [lookups, setLookups] = useState<ProfileLookupsEnvelope['data'] | null>(null);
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
    setErrorMessage(null);
    setIsLoading(true);
    try {
      const client = createBrowserApiClient();
      const filters = overrideReset
        ? { page: 1, limit: 12 }
        : {
            page: targetPage,
            limit: 12,
            search: search.trim() || undefined,
            rankId: rankId || undefined,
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
    Promise.all([
      client.getProfileOptions(),
      client.searchJobs({ page: 1, limit: 12, search: initialSearch.trim() || undefined }),
    ])
      .then(([lookupRes, jobsRes]) => {
        if (!active) return;
        setLookups(lookupRes.data);
        setJobs(jobsRes.data.items);
        setPage(jobsRes.data.pagination.page);
        setTotalPages(jobsRes.data.pagination.totalPages);
        setTotal(jobsRes.data.pagination.total);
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
  }, [initialSearch]);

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

  return (
    <div className="maritime-page-bg min-h-screen">
      <ApplicantHeader activePath="/jobs" />

      <main className="portal-main relative mx-auto max-w-5xl space-y-6 px-6 py-8">
        <div className="relative overflow-hidden rounded-2xl border border-[#133B6A]/20 bg-gradient-to-r from-[#0B2545] via-[#133B6A] to-[#1a4f8a] px-6 py-6 text-white shadow-lg">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#E28E28]/20 blur-2xl" />
          <div className="pointer-events-none absolute bottom-0 right-24 h-24 w-24 rounded-full bg-sky-300/10 blur-xl" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-200/90">
            Maritime Careers
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
            {JOBS_COPY.search.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-200/90">{JOBS_COPY.search.subtitle}</p>
        </div>
        <Card
          title="Search filters"
          subtitle="Refine by rank, vessel, location, and joining window."
        >
          <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-3">
            <TextField
              label="Keyword"
              name="search"
              placeholder={JOBS_COPY.search.searchPlaceholder}
              value={search}
              onChange={setSearch}
            />
            <SelectField
              label={JOBS_COPY.search.rankLabel}
              name="rankId"
              value={rankId}
              onChange={setRankId}
              options={[
                { value: '', label: JOBS_COPY.search.allRanksOption },
                ...(lookups?.ranks ?? []).map((rank) => ({ value: rank.id, label: rank.name })),
              ]}
            />
            <SelectField
              label={JOBS_COPY.search.vesselTypeLabel}
              name="vesselTypeId"
              value={vesselTypeId}
              onChange={setVesselTypeId}
              options={[
                { value: '', label: JOBS_COPY.search.allVesselTypesOption },
                ...(lookups?.vesselTypes ?? []).map((vt) => ({ value: vt.id, label: vt.name })),
              ]}
            />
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
            <div className="flex items-end gap-2">
              <Button type="submit">{JOBS_COPY.search.applyFiltersButton}</Button>
              <Button type="button" variant="secondary" onPress={handleReset}>
                {JOBS_COPY.search.clearFiltersButton}
              </Button>
            </div>
          </form>
        </Card>

        {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}

        {isLoading ? (
          <Card title="...">
            <p className="text-sm text-[#64748B]">Loading open verified positions...</p>
          </Card>
        ) : jobs.length === 0 ? (
          <Card title={JOBS_COPY.search.emptyTitle}>
            <p className="text-sm text-[#475569]">{JOBS_COPY.search.emptyMessage}</p>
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
      </main>
    </div>
  );
}
