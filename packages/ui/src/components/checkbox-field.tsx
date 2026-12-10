'use client';

import type { ReactNode } from 'react';
import { Checkbox as AriaCheckbox } from 'react-aria-components';
import { cn } from '../lib/cn';

export interface CheckboxFieldProps {
  id?: string;
  isSelected: boolean;
  onChange: (selected: boolean) => void;
  children: ReactNode;
  className?: string;
}

export function CheckboxField({
  id,
  isSelected,
  onChange,
  children,
  className,
}: CheckboxFieldProps) {
  return (
    <AriaCheckbox
      id={id}
      isSelected={isSelected}
      onChange={onChange}
      className={cn(
        'group flex items-start gap-2.5 text-xs leading-relaxed text-[#475569] cursor-pointer select-none',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
          'group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[#E28E28]',
          isSelected
            ? 'border-[#0B2545] bg-[#0B2545] text-white'
            : 'border-[#CBD5E1] bg-white text-transparent',
        )}
      >
        <svg viewBox="0 0 12 10" className="h-2.5 w-2.5 fill-none stroke-current stroke-2">
          <path d="M1 5l3 3 7-7" />
        </svg>
      </span>
      <span>{children}</span>
    </AriaCheckbox>
  );
}
