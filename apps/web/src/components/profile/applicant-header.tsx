'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PortalHeader } from '@maritime/ui';
import { PROFILE_COPY } from '../../copy/profile';
import { createBrowserApiClient, ensureCsrfCookie } from '../../lib/auth-client';

export function ApplicantHeader(_props?: {
  activePath?: '/profile' | '/profile/summary' | '/jobs' | '/applications' | '/employers';
}) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const linkClass =
    'rounded-full px-3.5 py-1.5 text-slate-200/90 hover:bg-white/10 hover:text-white transition-colors';

  async function handleLogout(): Promise<void> {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      await client.logout();
    } catch {
      // Redirect even if the session is already missing.
    } finally {
      router.push('/');
      router.refresh();
    }
  }

  return (
    <PortalHeader
      brandTitle={PROFILE_COPY.header.brandTitle}
      brandSubtitle={PROFILE_COPY.header.brandSubtitle}
      nav={
        <>
          <Link href="/jobs" className={linkClass}>
            Vacancies
          </Link>
          <Link href="/employers" className={linkClass}>
            Employers
          </Link>
          <div className="inline-flex items-center gap-1">
            <Link href="/profile" className={linkClass}>
              My Profile
            </Link>
            <button
              type="button"
              onClick={() => {
                void handleLogout();
              }}
              aria-label="Log out"
              title="Log out"
              disabled={isLoggingOut}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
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
          </div>
        </>
      }
    />
  );
}
