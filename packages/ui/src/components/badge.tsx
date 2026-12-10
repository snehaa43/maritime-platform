import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface BadgeProps {
  tone?: 'navy' | 'amber' | 'success' | 'danger' | 'neutral';
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<BadgeProps['tone']>, string> = {
  navy: 'bg-[#0B2545] text-white',
  amber: 'bg-amber-100 text-amber-900 border border-amber-300',
  success: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  danger: 'bg-red-50 text-red-800 border border-red-200',
  neutral: 'bg-slate-100 text-slate-700 border border-slate-200',
};

export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
