'use client';

import { cn } from '../lib/cn';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps {
  id?: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  description?: string;
  errorMessage?: string;
  isRequired?: boolean;
  isDisabled?: boolean;
  className?: string;
}

export function SelectField({
  id,
  name,
  label,
  value,
  onChange,
  options,
  placeholder,
  description,
  errorMessage,
  isRequired = false,
  isDisabled = false,
  className,
}: SelectFieldProps) {
  const selectId = id ?? `select-${name}`;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={selectId} className="text-xs font-semibold text-[#0F172A]">
        {label}
        {isRequired ? <span className="ml-0.5 text-[#DC2626]">*</span> : null}
      </label>
      <select
        id={selectId}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={isRequired}
        disabled={isDisabled}
        aria-invalid={Boolean(errorMessage)}
        className={cn(
          'h-11 w-full rounded-lg border bg-white px-3 text-sm text-[#0F172A] transition-colors',
          'focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]',
          'disabled:bg-slate-100 disabled:text-slate-500',
          errorMessage ? 'border-[#DC2626]' : 'border-[#CBD5E1]',
        )}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {description && !errorMessage ? (
        <span className="text-xs text-[#64748B]">{description}</span>
      ) : null}
      {errorMessage ? (
        <span className="text-xs font-medium text-[#DC2626]">{errorMessage}</span>
      ) : null}
    </div>
  );
}
