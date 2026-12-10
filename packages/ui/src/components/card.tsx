import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface CardProps {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Card({ title, subtitle, actions, children, className }: CardProps) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(11,37,69,0.18)] backdrop-blur-[1px] print:border-slate-300 print:shadow-none',
        className,
      )}
    >
      {title || actions ? (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="min-w-0">
            {title ? (
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#0B2545]">
                <span
                  className="inline-block h-4 w-1 rounded-full bg-[#E28E28]"
                  aria-hidden="true"
                />
                <span className="truncate">{title}</span>
              </h2>
            ) : null}
            {subtitle ? <p className="mt-1 pl-3 text-xs text-[#64748B]">{subtitle}</p> : null}
          </div>
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}
