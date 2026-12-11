import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface PortalHeaderProps {
  brandTitle: string;
  brandSubtitle?: string;
  nav?: ReactNode;
  rightSlot?: ReactNode;
  className?: string;
}

export function PortalHeader({
  brandTitle,
  brandSubtitle,
  nav,
  rightSlot,
  className,
}: PortalHeaderProps) {
  return (
    <header
      className={cn(
        'relative overflow-hidden border-b border-[#1d3f66] text-white print:hidden',
        className,
      )}
      style={{
        background: 'linear-gradient(120deg, #071A33 0%, #0B2545 45%, #133B6A 100%)',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle at 85% 20%, rgba(226,142,40,0.35), transparent 35%), radial-gradient(circle at 10% 80%, rgba(147,197,253,0.18), transparent 30%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#E28E28]/70 to-transparent"
      />
      <div className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#E28E28] text-xs font-bold text-[#081C34] shadow-[0_0_0_3px_rgba(226,142,40,0.15)]">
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
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">{brandTitle}</p>
            {brandSubtitle ? (
              <p className="text-[11px] tracking-wide text-slate-300/90">{brandSubtitle}</p>
            ) : null}
          </div>
        </div>
        {nav ? (
          <nav className="flex flex-wrap items-center gap-2 text-xs font-medium">{nav}</nav>
        ) : null}
        {rightSlot ? <div className="flex items-center gap-3">{rightSlot}</div> : null}
      </div>
    </header>
  );
}
