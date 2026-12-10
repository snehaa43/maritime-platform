'use client';

import Link from 'next/link';
import { PortalHeader } from '@maritime/ui';
import { PROFILE_COPY } from '../../copy/profile';

export function ApplicantHeader({
  activePath,
}: {
  activePath: '/profile' | '/profile/summary' | '/jobs' | '/applications';
}) {
  const linkClass = (path: string) =>
    path === activePath
      ? 'rounded-md bg-white/15 px-3 py-1.5 text-white'
      : 'rounded-md px-3 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white';

  return (
    <PortalHeader
      brandTitle={PROFILE_COPY.header.brandTitle}
      brandSubtitle={PROFILE_COPY.header.brandSubtitle}
      nav={
        <>
          <Link href="/jobs" className={linkClass('/jobs')}>
            {PROFILE_COPY.header.jobsLink}
          </Link>
          <Link href="/applications" className={linkClass('/applications')}>
            {PROFILE_COPY.header.applicationsLink}
          </Link>
          <Link href="/profile" className={linkClass('/profile')}>
            {PROFILE_COPY.header.profileLink}
          </Link>
          <Link href="/profile/summary" className={linkClass('/profile/summary')}>
            {PROFILE_COPY.header.summaryLink}
          </Link>
          <Link href="/login" className={linkClass('/login')}>
            {PROFILE_COPY.header.accountLink}
          </Link>
        </>
      }
    />
  );
}
