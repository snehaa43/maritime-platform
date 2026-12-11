'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AUTH_COPY } from '../../copy/auth';
import { useBrowserSessionUser } from '../../lib/auth-client';
import { getPostAuthRoute } from '../../lib/demo-auth';
import { LandingHeroIntro, LandingStatCards } from './landing-shell';

type PortalRoleTab = 'APPLICANT' | 'RECRUITER';

export interface FeaturedJobPreview {
  id: string;
  title: string;
  companyName: string;
  rankName: string;
  location: string;
}

export interface LandingCardProps {
  featuredJobs?: FeaturedJobPreview[];
}

export function LandingCard({ featuredJobs = [] }: LandingCardProps) {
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
    <div className="flex flex-1 flex-col justify-between gap-8 py-6 sm:py-10">
      {/* Main Hero Row */}
      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Left Typography & CTAs */}
        <section className="space-y-5 lg:col-span-6">
          <LandingHeroIntro />

          {sessionUser ? (
            <div className="space-y-4 pt-1">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 text-xs text-[#0B2545] shadow-xs backdrop-blur-md">
                <span className="font-semibold uppercase tracking-wide text-[#475569]">
                  {AUTH_COPY.landing.signedInTitle}:
                </span>
                <span className="font-semibold">
                  {sessionUser.email ?? sessionUser.phone ?? sessionUser.id}
                </span>
                <span className="rounded-full bg-[#0B2545] px-2 py-0.5 text-[10px] font-semibold text-white">
                  {sessionUser.role}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={getPostAuthRoute(sessionUser.role)}
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#F59223] px-6 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#DF7F14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2545]"
                >
                  <span>
                    {sessionUser.role === 'RECRUITER' || sessionUser.role === 'COMPANY_ADMIN'
                      ? AUTH_COPY.landing.openRecruiterPortalCta
                      : AUTH_COPY.landing.openApplicantPortalCta}
                  </span>
                  <span aria-hidden="true">→</span>
                </Link>

                <Link
                  href="/jobs"
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/85 bg-white/75 px-5 text-sm font-semibold text-[#0B2545] shadow-xs backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2545]"
                >
                  <span>{AUTH_COPY.landing.browseVacanciesCta}</span>
                  <span aria-hidden="true">→</span>
                </Link>

                <Link
                  href="/login"
                  className="inline-flex h-12 items-center rounded-xl border border-[#CBD5E1]/90 bg-white/70 px-5 text-sm font-semibold text-[#0F172A] backdrop-blur-md transition-colors hover:bg-white"
                >
                  {AUTH_COPY.landing.manageAccountLink}
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4 pt-1">
              <div
                role="tablist"
                aria-label="Select account role"
                className="inline-flex rounded-full border border-white/80 bg-white/65 p-1 shadow-xs backdrop-blur-md"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={roleTab === 'APPLICANT'}
                  onClick={() => setRoleTab('APPLICANT')}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    roleTab === 'APPLICANT'
                      ? 'bg-[#0B2545] text-white shadow-xs'
                      : 'text-[#334155] hover:text-[#0B2545]'
                  }`}
                >
                  {AUTH_COPY.landing.seafarerTab}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={roleTab === 'RECRUITER'}
                  onClick={() => setRoleTab('RECRUITER')}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    roleTab === 'RECRUITER'
                      ? 'bg-[#0B2545] text-white shadow-xs'
                      : 'text-[#334155] hover:text-[#0B2545]'
                  }`}
                >
                  {AUTH_COPY.landing.employerTab}
                </button>
              </div>

              <p className="max-w-md text-xs leading-relaxed text-[#334155] sm:text-sm">
                {summary}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={`/register?role=${roleTab}`}
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#F59223] px-6 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#DF7F14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2545]"
                >
                  <span>{AUTH_COPY.landing.createAccountCta}</span>
                  <span aria-hidden="true">→</span>
                </Link>

                <Link
                  href="/login"
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/85 bg-white/75 px-6 text-sm font-semibold text-[#0B2545] shadow-xs backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2545]"
                >
                  <span>{AUTH_COPY.landing.signInCta}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Right Floating Glass Card */}
        <section className="flex justify-end lg:col-span-6">
          {activeSpotlight ? (
            <Link
              href={`/jobs/${activeSpotlight.id}`}
              className="w-full max-w-xs rounded-2xl border border-white/75 bg-white/70 p-4 text-[#0B2545] shadow-[0_14px_34px_-12px_rgba(11,37,69,0.22)] backdrop-blur-md transition-colors hover:bg-white/85"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#D97706] uppercase">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#10B981]" />
                  Live vacancy spotlight
                </span>
                {featuredJobs.length > 1 ? (
                  <span className="text-[10px] font-semibold text-[#475569]">
                    {(spotlightIndex % featuredJobs.length) + 1}/{featuredJobs.length}
                  </span>
                ) : null}
              </div>
              <p className="mt-2 truncate text-sm font-bold text-[#0B2545]">
                {activeSpotlight.title}
              </p>
              <p className="mt-0.5 truncate text-xs text-[#475569]">
                {activeSpotlight.companyName} · {activeSpotlight.rankName}
              </p>
              <p className="mt-1 truncate text-[11px] font-medium text-[#1D70A2]">
                {activeSpotlight.location}
              </p>
            </Link>
          ) : null}
        </section>
      </div>

      {/* Bottom Frosted Glass Stat Cards Row */}
      <div className="space-y-4">
        <LandingStatCards className="max-w-3xl" />

        <div className="flex justify-center pt-1">
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-4 items-center justify-center rounded-full border border-white/55 bg-white/10 backdrop-blur-xs"
          >
            <span className="h-1.5 w-0.5 animate-bounce rounded-full bg-white/85" />
          </span>
        </div>
      </div>
    </div>
  );
}
