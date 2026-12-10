'use client';

import { FieldError, Input, Label, Text, TextField as AriaTextField } from 'react-aria-components';
import { cn } from '../lib/cn';

export interface TextFieldProps {
  id?: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'email' | 'tel' | 'password' | 'date' | 'number';
  placeholder?: string;
  description?: string;
  errorMessage?: string;
  autoComplete?: string;
  inputMode?: 'text' | 'email' | 'tel' | 'numeric';
  maxLength?: number;
  isRequired?: boolean;
  isDisabled?: boolean;
  className?: string;
}

export function TextField({
  id,
  name,
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  description,
  errorMessage,
  autoComplete,
  inputMode,
  maxLength,
  isRequired = false,
  isDisabled = false,
  className,
}: TextFieldProps) {
  return (
    <AriaTextField
      id={id}
      name={name}
      value={value}
      onChange={onChange}
      type={type}
      isRequired={isRequired}
      isDisabled={isDisabled}
      isInvalid={Boolean(errorMessage)}
      className={cn('flex flex-col gap-1.5', className)}
    >
      <Label className="text-xs font-semibold text-[#0F172A]">
        {label}
        {isRequired ? <span className="ml-0.5 text-[#DC2626]">*</span> : null}
      </Label>
      <Input
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        className={cn(
          'h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-[#0F172A] placeholder:text-[#64748B] transition-colors',
          'focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]',
          'disabled:bg-slate-100 disabled:text-slate-500',
          errorMessage ? 'border-[#DC2626]' : 'border-[#CBD5E1]',
        )}
      />
      {description && !errorMessage ? (
        <Text slot="description" className="text-xs text-[#64748B]">
          {description}
        </Text>
      ) : null}
      {errorMessage ? (
        <FieldError className="text-xs font-medium text-[#DC2626]">{errorMessage}</FieldError>
      ) : null}
    </AriaTextField>
  );
}
