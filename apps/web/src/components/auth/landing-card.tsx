'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SegmentedTabs } from '@maritime/ui';
import { AUTH_COPY } from '../../copy/auth';
import { useBrowserSessionUser } from '../../lib/auth-client';
import { getPostAuthRoute } from '../../lib/demo-auth';

type PortalRoleTab = 'APPLICANT' | 'RECRUITER';

export interface FeaturedJobPreview {
  id: string;
  title: string;
  companyName: string;
  rankName: string;
  location: string;
}

export interface LandingCardProps {
  apiHealthLabel: string;
  featuredJobs?: FeaturedJobPreview[];
}

export function LandingCard({ apiHealthLabel, featuredJobs = [] }: LandingCardProps) {
  const { sessionUser } = useBrowserSessionUser();
  const [roleTab, setRoleTab] = useState<PortalRoleTab>('APPLICANT');
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  useEffect(() => {
    if (featuredJobs.length <= 1) return;
    const timer = window.setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % featuredJobs.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [featuredJobs.length]);

  const activeSpotlight =
    featuredJobs.length > 0 ? featuredJobs[spotlightIndex % featuredJobs.length] : null;

  const summary =
    roleTab === 'APPLICANT' ? AUTH_COPY.landing.seafarerSummary : AUTH_COPY.landing.employerSummary;

  return (
    <div>
      {sessionUser ? (
        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#64748B]">
                {AUTH_COPY.landing.signedInTitle}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#0F172A]">
                {sessionUser.email ?? sessionUser.phone ?? sessionUser.id}
              </p>
            </div>
            <span className="rounded-full bg-[#0B2545] px-2.5 py-1 text-[11px] font-semibold text-white">
              {sessionUser.role}
            </span>
          </div>

          {activeSpotlight ? (
            <Link
              href={`/jobs/${activeSpotlight.id}`}
              className="block rounded-lg border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 transition-colors hover:bg-amber-50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#B45309] uppercase">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#10B981]" />
                  Live vacancy spotlight
                </span>
                {featuredJobs.length > 1 ? (
                  <span className="text-[10px] font-medium text-[#64748B]">
                    {(spotlightIndex % featuredJobs.length) + 1}/{featuredJobs.length}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 truncate text-xs font-semibold text-[#0B2545]">
                {activeSpotlight.title}
              </p>
              <p className="truncate text-[11px] text-[#475569]">
                {activeSpotlight.companyName} · {activeSpotlight.rankName} ·{' '}
                {activeSpotlight.location}
              </p>
            </Link>
          ) : null}

          <div className="flex flex-col gap-2.5">
            <Link
              href={getPostAuthRoute(sessionUser.role)}
              className="inline-flex h-11 items-center justify-center rounded-lg bg-[#0B2545] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#133B6A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E28E28]"
            >
              {sessionUser.role === 'RECRUITER' || sessionUser.role === 'COMPANY_ADMIN'
                ? AUTH_COPY.landing.openRecruiterPortalCta
                : AUTH_COPY.landing.openApplicantPortalCta}
            </Link>

            <Link
              href="/jobs"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-5 text-xs font-semibold text-[#0B2545] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E28E28]"
            >
              {AUTH_COPY.landing.browseVacanciesCta}
            </Link>

            <Link
              href="/login"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-[#CBD5E1] bg-[#F1F5F9] px-5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E28E28]"
            >
              {AUTH_COPY.landing.manageAccountLink}
            </Link>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-[#64748B]">
            <span>{AUTH_COPY.landing.footNote}</span>
            <span className="shrink-0 font-medium text-[#0F172A]">
              {AUTH_COPY.landing.apiHealthLabel}: {apiHealthLabel}
            </span>
          </div>
        </div>
      ) : (
        <>
          <SegmentedTabs
            ariaLabel="Select account role"
            options={[
              { value: 'APPLICANT', label: AUTH_COPY.landing.seafarerTab },
              { value: 'RECRUITER', label: AUTH_COPY.landing.employerTab },
            ]}
            value={roleTab}
            onChange={setRoleTab}
          />

          <div className="space-y-4 p-6">
            <p className="text-sm leading-relaxed text-[#475569]">{summary}</p>

            {activeSpotlight ? (
              <Link
                href={`/jobs/${activeSpotlight.id}`}
                className="block rounded-lg border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 transition-colors hover:bg-amber-50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#B45309] uppercase">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#10B981]" />
                    Live vacancy spotlight
                  </span>
                  {featuredJobs.length > 1 ? (
                    <span className="text-[10px] font-medium text-[#64748B]">
                      {(spotlightIndex % featuredJobs.length) + 1}/{featuredJobs.length}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 truncate text-xs font-semibold text-[#0B2545]">
                  {activeSpotlight.title}
                </p>
                <p className="truncate text-[11px] text-[#475569]">
                  {activeSpotlight.companyName} · {activeSpotlight.rankName} ·{' '}
                  {activeSpotlight.location}
                </p>
              </Link>
            ) : null}

            <div className="flex flex-col gap-2.5">
              <Link
                href={`/register?role=${roleTab}`}
                className="inline-flex h-11 items-center justify-center rounded-lg bg-[#0B2545] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#133B6A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E28E28]"
              >
                {AUTH_COPY.landing.createAccountCta}
              </Link>

              <Link
                href="/login"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-[#CBD5E1] bg-[#F1F5F9] px-5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E28E28]"
              >
                {AUTH_COPY.landing.signInCta}
              </Link>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-[#64748B]">
              <span>{AUTH_COPY.landing.footNote}</span>
              <span className="shrink-0 font-medium text-[#0F172A]">
                {AUTH_COPY.landing.apiHealthLabel}: {apiHealthLabel}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
