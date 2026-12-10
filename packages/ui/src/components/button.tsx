'use client';

import type { ReactNode } from 'react';
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from 'react-aria-components';
import { cn } from '../lib/cn';

export interface ButtonProps extends Omit<AriaButtonProps, 'className' | 'children'> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'lg';
  isLoading?: boolean;
  className?: string;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[#0B2545] text-white shadow-[0_2px_8px_rgba(11,37,69,0.25)] hover:bg-[#133B6A] pressed:bg-[#071A33] disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none',
  secondary:
    'bg-[#F1F5F9] text-[#0F172A] border border-[#CBD5E1] hover:bg-slate-200 pressed:bg-slate-300 disabled:opacity-50',
  ghost:
    'bg-transparent text-[#0B2545] hover:bg-slate-100 pressed:bg-slate-200 disabled:opacity-50',
  danger: 'bg-[#DC2626] text-white hover:bg-red-700 pressed:bg-red-800 disabled:bg-red-300',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'lg',
  isLoading = false,
  isDisabled,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <AriaButton
      {...rest}
      isDisabled={Boolean(isDisabled || isLoading)}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E28E28]',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
    >
      {isLoading ? <span aria-hidden="true">...</span> : null}
      <span>{children}</span>
    </AriaButton>
  );
}
