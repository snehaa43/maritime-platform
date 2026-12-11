'use client';

import Link from 'next/link';
import { PROFILE_COPY } from '../../copy/profile';

export type ApplicantSidebarKey =
  'matched-vacancies' | 'my-applications' | 'my-cv' | 'dashboard' | 'summary-pdf';

interface ApplicantSidebarProps {
  active?: ApplicantSidebarKey | null;
}

const baseItem = 'group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all duration-150';
const activeItem = 'bg-white text-[#0B2545] shadow-xs ring-1 ring-[#0B2545]/10';
const inactiveItem = 'text-[#153456] hover:bg-white/60 hover:text-[#0B2545]';

function Icon({ name, active }: { name: ApplicantSidebarKey; active: boolean }) {
  const cls = active ? 'text-white' : 'text-[#16426F] group-hover:text-[#0B2545]';
  const common = {
    className: `h-4 w-4 shrink-0 ${cls}`,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };
  switch (name) {
    case 'matched-vacancies':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
          <path d="M8 11h6M11 8v6" />
        </svg>
      );
    case 'my-applications':
      return (
        <svg {...common}>
          <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z" />
          <path d="M14 2v5h5M9 13h6M9 17h4" />
        </svg>
      );
    case 'my-cv':
      return (
        <svg {...common}>
          <path d="M20 21a8 8 0 0 0-16 0" />
          <circle cx="12" cy="7" r="4" />
          <path d="M14 2H7a2 2 0 0 0-2 2v4" opacity=".45" />
        </svg>
      );
    case 'dashboard':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'summary-pdf':
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3" />
        </svg>
      );
  }
}

export function ApplicantSidebar({ active }: ApplicantSidebarProps) {
  const items: Array<{
    key: ApplicantSidebarKey;
    href: string;
    label: string;
    hint: string;
  }> = [
    {
      key: 'matched-vacancies',
      href: '/jobs?matched=1',
      label: PROFILE_COPY.sidebar.matchedVacancies,
      hint: PROFILE_COPY.sidebar.matchedVacanciesHint,
    },
    {
      key: 'my-applications',
      href: '/applications',
      label: PROFILE_COPY.sidebar.myApplications,
      hint: PROFILE_COPY.sidebar.myApplicationsHint,
    },
    {
      key: 'my-cv',
      href: '/profile',
      label: PROFILE_COPY.sidebar.myCv,
      hint: PROFILE_COPY.sidebar.myCvHint,
    },
    {
      key: 'dashboard',
      href: '/profile/dashboard',
      label: PROFILE_COPY.sidebar.dashboard,
      hint: PROFILE_COPY.sidebar.dashboardHint,
    },
    {
      key: 'summary-pdf',
      href: '/profile/summary',
      label: PROFILE_COPY.sidebar.summaryPdf,
      hint: PROFILE_COPY.sidebar.summaryPdfHint,
    },
  ];

  return (
    <aside className="self-start lg:sticky lg:top-6">
      <div
        className="rounded-2xl border border-[#B5CEE6] p-3.5 shadow-[0_1px_3px_rgba(11,37,69,0.06),0_10px_24px_-14px_rgba(11,37,69,0.18)]"
        style={{
          background: 'linear-gradient(180deg, #DCEAF7 0%, #CEE1F3 58%, #C3D9EE 100%)',
        }}
      >
        <p className="mb-2.5 border-b border-[#AFC9E2] px-2.5 pb-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#133B6A]">
          {PROFILE_COPY.sidebar.title}
        </p>
        <nav aria-label="Profile workspace" className="space-y-1">
          {items.map((item) => {
            const isActive = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`${baseItem} ${isActive ? activeItem : inactiveItem}`}
              >
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    isActive
                      ? 'bg-[#0B2545]'
                      : 'bg-white/75 ring-1 ring-[#0B2545]/8 group-hover:bg-white'
                  }`}
                >
                  <Icon name={item.key} active={isActive} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold leading-5">
                    {item.label}
                  </span>
                  <span className="block truncate text-[11px] leading-4 text-[#426182]">
                    {item.hint}
                  </span>
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
