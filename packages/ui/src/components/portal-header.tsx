import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface PortalHeaderProps {
  brandTitle: string;
  brandSubtitle?: string;
  brandSlot?: ReactNode;
  brandTitleClassName?: string;
  nav?: ReactNode;
  rightSlot?: ReactNode;
  className?: string;
}

export function PortalHeader({
  brandTitle,
  brandSubtitle,
  brandSlot,
  brandTitleClassName,
  nav,
  rightSlot,
  className,
}: PortalHeaderProps) {
  return (
    <header
      className={cn(
        'relative overflow-hidden border-b border-[#CBD5E1]/85 text-[#0B2545] backdrop-blur-md print:hidden',
        className,
      )}
      style={{
        background:
          'linear-gradient(120deg, rgba(232, 239, 246, 0.96) 0%, rgba(226, 235, 244, 0.94) 55%, rgba(220, 229, 239, 0.96) 100%)',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(circle at 85% 20%, rgba(245,146,35,0.10), transparent 38%), radial-gradient(circle at 12% 75%, rgba(255,255,255,0.55), transparent 40%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#F59223]/45 to-transparent"
      />
      <div className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        {brandSlot ? (
          brandSlot
        ) : (
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#0B2545] bg-white/85 text-[#0B2545] shadow-xs backdrop-blur-xs">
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
            <div className="flex flex-col leading-none">
              <p
                className={cn(
                  'text-xl font-bold tracking-[0.02em] text-[#0B2545]',
                  brandTitleClassName,
                )}
                style={
                  brandTitleClassName
                    ? undefined
                    : { fontFamily: "'Playfair Display', Georgia, serif" }
                }
              >
                {brandTitle}
              </p>
              {brandSubtitle ? (
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#475569]">
                  {brandSubtitle}
                </p>
              ) : null}
            </div>
          </div>
        )}
        {nav ? (
          <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-[#1E293B]">
            {nav}
          </nav>
        ) : null}
        {rightSlot ? <div className="flex items-center gap-3">{rightSlot}</div> : null}
      </div>
    </header>
  );
}
