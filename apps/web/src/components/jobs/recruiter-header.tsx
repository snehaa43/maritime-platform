'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PortalHeader } from '@maritime/ui';
import { JOBS_COPY } from '../../copy/jobs';
import {
  createBrowserApiClient,
  ensureCsrfCookie,
  notifyBrowserSessionChanged,
} from '../../lib/auth-client';
import { MaritimeBrandLogo } from '../auth/maritime-brand-logo';

export function RecruiterHeader({
  activePath,
}: {
  activePath: '/company' | '/recruiter/jobs' | '/recruiter/applications';
}) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const linkClass = (path: string) =>
    path === activePath
      ? 'relative py-1 font-semibold text-[#0B2545] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-[#F59223] transition-colors'
      : 'relative py-1 text-[#1E293B] hover:text-[#0B2545] transition-colors';

  async function handleLogout(): Promise<void> {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await ensureCsrfCookie();
      await createBrowserApiClient().logout();
      notifyBrowserSessionChanged(null);
    } catch {
      // Redirect even if the session is already missing.
    } finally {
      router.push('/');
      router.refresh();
    }
  }

  return (
    <PortalHeader
      brandTitle={JOBS_COPY.header.brandTitle}
      brandSubtitle={JOBS_COPY.header.brandSubtitle}
      brandSlot={<MaritimeBrandLogo />}
      nav={
        <>
          <Link href="/" className={linkClass('/')}>
            Home
          </Link>
          <Link href="/company" className={linkClass('/company')}>
            {JOBS_COPY.header.recruiterCompanyLink}
          </Link>
          <Link href="/recruiter/jobs" className={linkClass('/recruiter/jobs')}>
            {JOBS_COPY.header.recruiterJobsLink}
          </Link>
          <Link href="/recruiter/applications" className={linkClass('/recruiter/applications')}>
            {JOBS_COPY.header.recruiterTrackingLink}
          </Link>
          <button
            type="button"
            onClick={() => {
              void handleLogout();
            }}
            aria-label="Log out"
            title="Log out"
            disabled={isLoggingOut}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#334155] transition-colors hover:bg-[#0B2545]/10 hover:text-[#0B2545] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </>
      }
    />
  );
}
