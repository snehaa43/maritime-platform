'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Playfair_Display } from 'next/font/google';
import { AUTH_COPY } from '../../copy/auth';
import {
  createBrowserApiClient,
  ensureCsrfCookie,
  notifyBrowserSessionChanged,
  useBrowserSessionUser,
} from '../../lib/auth-client';
import { getPostAuthRoute } from '../../lib/demo-auth';

const brandFont = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  display: 'swap',
});

export function LandingHeader() {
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
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
      <Link href="/" className="group inline-flex items-center gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E28E28] text-sm font-bold text-[#081C34] shadow-[0_0_0_4px_rgba(226,142,40,0.12)] transition-transform group-hover:scale-[1.02]">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="8" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
            <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" fill="currentColor" stroke="none" />
          </svg>
        </span>
        <span className="flex flex-col leading-none">
          <span
            className={`${brandFont.className} text-2xl font-semibold tracking-[0.01em] text-white sm:text-[28px]`}
          >
            Maritime
          </span>
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-slate-300/85">
            Recruitment Platform
          </span>
        </span>
      </Link>

      <nav
        aria-label="Primary"
        className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium"
      >
        <Link href="/jobs" className="text-slate-200/90 transition-colors hover:text-white">
          Vacancies
        </Link>
        <Link href="/employers" className="text-slate-200/90 transition-colors hover:text-white">
          Employers
        </Link>

        {sessionUser ? (
          <>
            <Link
              href={workspaceHref}
              className="inline-flex h-10 items-center rounded-lg border border-[#E28E28]/70 bg-[#E28E28]/15 px-4 text-sm font-semibold text-[#F6C57A] transition-colors hover:bg-[#E28E28] hover:text-[#081C34]"
            >
              {workspaceLabel}
            </Link>
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={() => {
                void handleLogout();
              }}
              className="text-slate-200/90 transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {AUTH_COPY.landing.logoutCta}
            </button>
          </>
        ) : !isCheckingSession ? (
          <>
            <Link href="/register" className="text-slate-200/90 transition-colors hover:text-white">
              Free Registration
            </Link>
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-lg border border-[#E28E28]/70 bg-[#E28E28]/10 px-4 text-sm font-semibold text-[#F6C57A] transition-colors hover:bg-[#E28E28] hover:text-[#081C34]"
            >
              Log in
            </Link>
          </>
        ) : null}
      </nav>
    </header>
  );
}
