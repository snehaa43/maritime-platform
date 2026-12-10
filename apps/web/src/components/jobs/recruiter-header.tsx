'use client';

import Link from 'next/link';
import { PortalHeader } from '@maritime/ui';
import { JOBS_COPY } from '../../copy/jobs';

export function RecruiterHeader({ activePath }: { activePath: '/company' | '/recruiter/jobs' }) {
  const linkClass = (path: string) =>
    path === activePath
      ? 'rounded-full bg-white/15 px-3.5 py-1.5 text-white ring-1 ring-white/20 shadow-sm'
      : 'rounded-full px-3.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors';

  return (
    <PortalHeader
      brandTitle={JOBS_COPY.header.brandTitle}
      brandSubtitle={JOBS_COPY.header.brandSubtitle}
      nav={
        <>
          <Link href="/company" className={linkClass('/company')}>
            {JOBS_COPY.header.recruiterCompanyLink}
          </Link>
          <Link href="/recruiter/jobs" className={linkClass('/recruiter/jobs')}>
            {JOBS_COPY.header.recruiterJobsLink}
          </Link>
          <Link
            href="/jobs"
            className="rounded-full px-3.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            {JOBS_COPY.header.browseJobsLink}
          </Link>
          <Link
            href="/login"
            className="rounded-full px-3.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            {JOBS_COPY.header.accountLink}
          </Link>
        </>
      }
    />
  );
}
