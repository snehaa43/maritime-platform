'use client';

import Link from 'next/link';
import { PROFILE_COPY } from '../../copy/profile';

export type ApplicantSidebarKey =
  'matched-vacancies' | 'my-applications' | 'my-cv' | 'premium-account';

interface ApplicantSidebarProps {
  active: ApplicantSidebarKey;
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
    case 'premium-account':
      return (
        <svg {...common}>
          <path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.8l6.5-.9L12 3Z" />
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
    badge?: string;
  }> = [
    {
      key: 'matched-vacancies',
      href: '/jobs',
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
      href: '/login?next=/profile',
      label: PROFILE_COPY.sidebar.myCv,
      hint: PROFILE_COPY.sidebar.myCvHint,
    },
    {
      key: 'premium-account',
      href: '#premium-account',
      label: PROFILE_COPY.sidebar.premiumAccount,
      hint: PROFILE_COPY.sidebar.premiumAccountHint,
      badge: PROFILE_COPY.sidebar.premiumBadge,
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
            const isPremium = item.key === 'premium-account';
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`${baseItem} ${isActive ? activeItem : inactiveItem}`}
              >
                <Icon name={item.key} active={isActive} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="block text-sm font-semibold leading-5">{item.label}</span>
                    {isPremium && item.badge ? (
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isActive
                            ? 'bg-[#E28E28]/20 text-[#F6C57A] ring-1 ring-[#E28E28]/40'
                            : 'bg-amber-50 text-[#B45309] ring-1 ring-amber-200'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </span>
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
