'use client';

import { cn } from '../lib/cn';

export interface TextAreaFieldProps {
  id?: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  description?: string;
  errorMessage?: string;
  rows?: number;
  maxLength?: number;
  isRequired?: boolean;
  isDisabled?: boolean;
  className?: string;
}

export function TextAreaField({
  id,
  name,
  label,
  value,
  onChange,
  placeholder,
  description,
  errorMessage,
  rows = 3,
  maxLength,
  isRequired = false,
  isDisabled = false,
  className,
}: TextAreaFieldProps) {
  const fieldId = id ?? `textarea-${name}`;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={fieldId} className="text-xs font-semibold text-[#0F172A]">
        {label}
        {isRequired ? <span className="ml-0.5 text-[#DC2626]">*</span> : null}
      </label>
      <textarea
        id={fieldId}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
        maxLength={maxLength}
        required={isRequired}
        disabled={isDisabled}
        aria-invalid={Boolean(errorMessage)}
        className={cn(
          'w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B] transition-colors',
          'focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]',
          'disabled:bg-slate-100 disabled:text-slate-500',
          errorMessage ? 'border-[#DC2626]' : 'border-[#CBD5E1]',
        )}
      />
      {description && !errorMessage ? (
        <span className="text-xs text-[#64748B]">{description}</span>
      ) : null}
      {errorMessage ? (
        <span className="text-xs font-medium text-[#DC2626]">{errorMessage}</span>
      ) : null}
    </div>
  );
}
