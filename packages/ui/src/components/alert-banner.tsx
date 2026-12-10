import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface AlertBannerProps {
  tone: 'error' | 'success' | 'info';
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<AlertBannerProps['tone'], string> = {
  error: 'border-red-200 bg-[#FEF2F2] text-[#DC2626]',
  success: 'border-emerald-200 bg-[#ECFDF5] text-[#047857]',
  info: 'border-slate-200 bg-slate-50 text-[#0F172A]',
};

export function AlertBanner({ tone, children, className }: AlertBannerProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-lg border px-3.5 py-2.5 text-xs font-medium leading-relaxed',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </div>
  );
}
