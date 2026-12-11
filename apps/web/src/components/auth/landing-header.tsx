'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AUTH_COPY } from '../../copy/auth';
import {
  createBrowserApiClient,
  ensureCsrfCookie,
  notifyBrowserSessionChanged,
  useBrowserSessionUser,
} from '../../lib/auth-client';
import { getPostAuthRoute } from '../../lib/demo-auth';
import { MaritimeBrandLogo } from './maritime-brand-logo';

export function LandingHeader(props?: {
  activePath?: '/' | '/register' | '/login' | '/verify-otp';
}) {
  const activePath = props?.activePath ?? '/';
  const router = useRouter();
  const { sessionUser, isCheckingSession } = useBrowserSessionUser();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout(): Promise<void> {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await ensureCsrfCookie();
      await createBrowserApiClient().logout();
    } catch {
      // Clear local session state even if session already expired.
    } finally {
      notifyBrowserSessionChanged(null);
      setIsLoggingOut(false);
      router.refresh();
    }
  }

  const workspaceHref = sessionUser ? getPostAuthRoute(sessionUser.role) : '/login';
  const workspaceLabel =
    sessionUser && (sessionUser.role === 'RECRUITER' || sessionUser.role === 'COMPANY_ADMIN')
      ? AUTH_COPY.account.manageCompanyLink
      : AUTH_COPY.account.editProfileLink;

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 py-1">
      <MaritimeBrandLogo />

      <nav
        aria-label="Primary"
        className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-[#1E293B]"
      >
        <Link
          href="/"
          className={`relative py-1 transition-colors hover:text-[#0B2545] ${
            activePath === '/'
              ? 'font-semibold text-[#0B2545] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-[#F59223]'
              : ''
          }`}
        >
          Home
        </Link>
        <Link href="/jobs" className="transition-colors hover:text-[#0B2545]">
          Vacancies
        </Link>
        <Link href="/employers" className="transition-colors hover:text-[#0B2545]">
          Employers
        </Link>

        {sessionUser ? (
          <>
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={() => {
                void handleLogout();
              }}
              className="text-[#334155] transition-colors hover:text-[#0B2545] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {AUTH_COPY.landing.logoutCta}
            </button>
            <Link
              href={workspaceHref}
              className="inline-flex h-10 items-center rounded-lg bg-[#F59223] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#DF7F14]"
            >
              {workspaceLabel}
            </Link>
          </>
        ) : !isCheckingSession ? (
          <>
            <Link
              href="/register"
              className={`relative py-1 transition-colors hover:text-[#0B2545] ${
                activePath === '/register'
                  ? 'font-semibold text-[#0B2545] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-[#F59223]'
                  : ''
              }`}
            >
              Free Registration
            </Link>
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-lg bg-[#F59223] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#DF7F14]"
            >
              Log in
            </Link>
          </>
        ) : null}
      </nav>
    </header>
  );
}
