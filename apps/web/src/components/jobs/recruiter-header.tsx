'use client';

import Link from 'next/link';
import { PortalHeader } from '@maritime/ui';
import { JOBS_COPY } from '../../copy/jobs';

export function RecruiterHeader({ activePath }: { activePath: '/company' | '/recruiter/jobs' }) {
  const linkClass = (path: string) =>
    path === activePath
      ? 'rounded-md bg-white/15 px-3 py-1.5 text-white'
      : 'rounded-md px-3 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white';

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
          <Link href="/jobs" className="rounded-md px-3 py-1.5 text-slate-300 hover:text-white">
            {JOBS_COPY.header.browseJobsLink}
          </Link>
          <Link href="/login" className="rounded-md px-3 py-1.5 text-slate-300 hover:text-white">
            {JOBS_COPY.header.accountLink}
          </Link>
        </>
      }
    />
  );
}
