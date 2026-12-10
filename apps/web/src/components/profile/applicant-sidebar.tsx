'use client';

import Link from 'next/link';
import { PROFILE_COPY } from '../../copy/profile';

export type ApplicantSidebarKey = 'matched-vacancies' | 'my-applications' | 'my-cv' | 'summary-pdf';

interface ApplicantSidebarProps {
  active?: ApplicantSidebarKey | null;
}

const baseItem = 'group flex items-start gap-3 rounded-xl px-3 py-3 transition-colors';
const activeItem = 'bg-[#0B2545] text-white shadow-[0_6px_16px_rgba(11,37,69,0.22)]';
const inactiveItem = 'text-[#334155] hover:bg-slate-100';

function Icon({ name, active }: { name: ApplicantSidebarKey; active: boolean }) {
  const cls = active ? 'text-[#F6C57A]' : 'text-[#0B2545] group-hover:text-[#133B6A]';
  const common = {
    className: `mt-0.5 h-5 w-5 shrink-0 ${cls}`,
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
      key: 'summary-pdf',
      href: '/profile/summary',
      label: PROFILE_COPY.sidebar.summaryPdf,
      hint: PROFILE_COPY.sidebar.summaryPdfHint,
    },
  ];

  return (
    <aside className="self-start lg:sticky lg:top-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(11,37,69,0.18)] backdrop-blur-[1px]">
        <p className="px-2 pb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#64748B]">
          {PROFILE_COPY.sidebar.title}
        </p>
        <nav aria-label="Profile workspace" className="space-y-1.5">
          {items.map((item) => {
            const isActive = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`${baseItem} ${isActive ? activeItem : inactiveItem}`}
              >
                <Icon name={item.key} active={isActive} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-5">{item.label}</span>
                  <span
                    className={`mt-0.5 block text-[11px] leading-4 ${
                      isActive ? 'text-slate-200/90' : 'text-[#64748B]'
                    }`}
                  >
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
