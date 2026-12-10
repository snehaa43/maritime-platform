'use client';

import { cn } from '../lib/cn';

export interface SegmentedTabOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedTabsProps<T extends string> {
  ariaLabel: string;
  options: readonly SegmentedTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * Two-up or multi-up segmented card header matching the supplied maritime hero card pattern.
 */
export function SegmentedTabs<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
  className,
}: SegmentedTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('grid rounded-t-xl overflow-hidden border-b border-slate-200', className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'h-12 px-4 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E28E28]',
              selected
                ? 'bg-white text-[#0F172A]'
                : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A] hover:bg-slate-200/70',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
