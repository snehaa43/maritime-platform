'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { PublicCompanyItem } from '@maritime/contracts';
import { AlertBanner, Badge, Card, TextField } from '@maritime/ui';
import { createBrowserApiClient, formatApiErrorMessage } from '../../lib/auth-client';
import { ApplicantHeader } from '../profile/applicant-header';

function domainFromWebsite(website: string): string {
  try {
    const host = new URL(website.startsWith('http') ? website : `https://${website}`).hostname;
    return host.replace(/^www\./, '');
  } catch {
    return (
      website
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .split('/')[0] ?? website
    );
  }
}

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return String(n);
}

export function EmployersDirectory() {
  const [companies, setCompanies] = useState<PublicCompanyItem[]>([]);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const client = createBrowserApiClient();
    client
      .listPublicCompanies()
      .then((companiesRes) => {
        if (!active) return;
        setCompanies(companiesRes.data);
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
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter((c) => {
      const hay = `${c.legalName} ${c.website} ${domainFromWebsite(c.website)}`.toLowerCase();
      return hay.includes(q);
    });
  }, [companies, query]);

  return (
    <div className="maritime-page-bg min-h-screen">
      <ApplicantHeader />

      <main className="portal-main relative mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="relative overflow-hidden rounded-2xl border border-[#133B6A]/20 bg-gradient-to-r from-[#0B2545] via-[#133B6A] to-[#1a4f8a] px-6 py-6 text-white shadow-lg">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#E28E28]/20 blur-2xl" />
          <div className="pointer-events-none absolute bottom-0 right-24 h-24 w-24 rounded-full bg-sky-300/10 blur-xl" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-200/90">
            Trusted maritime employers
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
            Companies employing candidates
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-200/90">
            Browse verified companies hiring seafarers and cadets on the platform.
          </p>
        </div>

        <Card title="Find a company" subtitle="Search verified employers by name or website.">
          <div className="max-w-md">
            <TextField
              label="Search companies"
              name="companySearch"
              placeholder="Search by company name"
              value={query}
              onChange={setQuery}
            />
          </div>
        </Card>

        {errorMessage ? <AlertBanner tone="error">{errorMessage}</AlertBanner> : null}

        {isLoading ? (
          <Card title="Loading companies">
            <p className="text-sm text-[#64748B]">Loading verified employers...</p>
          </Card>
        ) : filtered.length === 0 ? (
          <Card title="No companies found">
            <p className="text-sm text-[#475569]">
              {companies.length === 0
                ? 'No verified companies are listed yet. Check back soon.'
                : 'No companies match your search.'}
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#64748B]">
              Showing {filtered.length} verified {filtered.length === 1 ? 'company' : 'companies'}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {filtered.map((company) => {
                const domain = domainFromWebsite(company.website);
                const websiteHref = company.website.startsWith('http')
                  ? company.website
                  : `https://${company.website}`;
                return (
                  <article
                    key={company.id}
                    className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_24px_-14px_rgba(11,37,69,0.22)] transition-shadow hover:shadow-[0_8px_28px_-12px_rgba(11,37,69,0.28)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-1.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`}
                          alt=""
                          className="h-8 w-8 rounded object-contain"
                          loading="lazy"
                        />
                      </div>
                      <Badge tone="success">Verified</Badge>
                    </div>

                    <h3 className="mt-4 line-clamp-2 min-h-[2.75rem] text-base font-semibold leading-6 text-[#0B2545]">
                      {company.legalName}
                    </h3>

                    <a
                      href={websiteHref}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 truncate text-xs text-[#2563EB] hover:underline"
                    >
                      {domain}
                    </a>

                    <div className="mt-5 flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
                      <div>
                        <p className="text-xl font-semibold tracking-tight text-[#0F172A]">
                          {formatCount(company.openJobsCount)}
                        </p>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                          Open {company.openJobsCount === 1 ? 'vacancy' : 'vacancies'}
                        </p>
                      </div>
                      <Link
                        href={`/jobs?search=${encodeURIComponent(company.legalName)}`}
                        className="inline-flex h-9 items-center rounded-lg bg-[#0B2545] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#133B6A]"
                      >
                        View jobs
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
