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
      className={cn('border-b border-slate-800 bg-[#081C34] text-white print:hidden', className)}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E28E28] text-xs font-bold text-[#081C34]">
            MR
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">{brandTitle}</p>
            {brandSubtitle ? <p className="text-[11px] text-slate-300">{brandSubtitle}</p> : null}
          </div>
        </div>
        {nav ? (
          <nav className="flex flex-wrap items-center gap-3 text-xs font-medium">{nav}</nav>
        ) : null}
        {rightSlot ? <div className="flex items-center gap-3">{rightSlot}</div> : null}
      </div>
    </header>
  );
}
