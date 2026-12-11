'use client';

import Link from 'next/link';

export function MaritimeBrandLogo({
  title = 'Maritime',
  subtitle = 'Recruitment Platform',
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <Link href="/" className="group inline-flex items-center gap-3">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#0B2545] bg-white/85 text-[#0B2545] shadow-xs backdrop-blur-xs transition-transform group-hover:scale-[1.03]">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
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
          className="text-xl font-bold tracking-[0.02em] text-[#0B2545] sm:text-2xl"
          style={{ fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif" }}
        >
          {title}
        </span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#475569]">
          {subtitle}
        </span>
      </span>
    </Link>
  );
}
