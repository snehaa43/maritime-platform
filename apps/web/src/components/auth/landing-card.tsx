'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SegmentedTabs } from '@maritime/ui';
import { AUTH_COPY } from '../../copy/auth';

type PortalRoleTab = 'APPLICANT' | 'RECRUITER';

export interface LandingCardProps {
  apiHealthLabel: string;
}

export function LandingCard({ apiHealthLabel }: LandingCardProps) {
  const [roleTab, setRoleTab] = useState<PortalRoleTab>('APPLICANT');

  const summary =
    roleTab === 'APPLICANT' ? AUTH_COPY.landing.seafarerSummary : AUTH_COPY.landing.employerSummary;

  return (
    <div>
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
    </div>
  );
}
