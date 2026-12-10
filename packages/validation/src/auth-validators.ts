import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from 'class-validator';

export const PASSWORD_POLICY_MESSAGE =
  'Password must be at least 6 characters long and contain at least one uppercase letter and one special character';

const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9\s]/;

export function isPasswordCompliant(password: string): boolean {
  return (
    password.length >= 6 &&
    password.length <= 128 &&
    UPPERCASE_REGEX.test(password) &&
    SPECIAL_CHAR_REGEX.test(password)
  );
}

/**
 * Enforces Phase 1 password policy: >= 6 chars, >= 1 uppercase, >= 1 special character.
 */
export function IsPlatformPassword(validationOptions?: ValidationOptions): PropertyDecorator {
  return (object: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isPlatformPassword',
      target: object.constructor,
      propertyName: String(propertyName),
      options: {
        message: PASSWORD_POLICY_MESSAGE,
        ...validationOptions,
      },
      validator: {
        validate(value: unknown): boolean {
          return typeof value === 'string' && isPasswordCompliant(value);
        },
      },
    });
  };
}

export interface ParsedPhoneNumber {
  e164: string;
  countryCode: string;
  nationalNumber: string;
}

/**
 * Normalizes an input phone string into canonical E.164 and verifies country-code allow-list.
 * Supports "+919876543210", "919876543210", or 10-digit national number when "91" is allowed.
 */
export function parseAndValidatePhone(
  rawPhone: string,
  allowedCountryCodes: readonly string[] = ['91'],
): ParsedPhoneNumber | null {
  const cleaned = rawPhone.trim().replace(/[\s()-]/g, '');
  if (!cleaned) return null;

  const sortedCodes = [...allowedCountryCodes]
    .map((c) => c.trim().replace(/^\+/, ''))
    .filter((c) => /^\d{1,4}$/.test(c))
    .sort((a, b) => b.length - a.length);

  if (sortedCodes.length === 0) return null;

  if (cleaned.startsWith('+')) {
    const digits = cleaned.slice(1);
    if (!/^\d{8,15}$/.test(digits)) return null;

    for (const code of sortedCodes) {
      if (digits.startsWith(code)) {
        const nationalNumber = digits.slice(code.length);
        if (nationalNumber.length >= 6 && nationalNumber.length <= 12) {
          if (code === '91' && !/^[6-9]\d{9}$/.test(nationalNumber)) {
            return null;
          }
          return {
            e164: `+${code}${nationalNumber}`,
            countryCode: code,
            nationalNumber,
          };
        }
      }
    }
    return null;
  }

  // Allow national 10-digit Indian mobile numbers when 91 is enabled
  if (sortedCodes.includes('91') && /^[6-9]\d{9}$/.test(cleaned)) {
    return {
      e164: `+91${cleaned}`,
      countryCode: '91',
      nationalNumber: cleaned,
    };
  }

  // Allow country-prefixed digits without leading '+'
  if (/^\d{8,15}$/.test(cleaned)) {
    for (const code of sortedCodes) {
      if (cleaned.startsWith(code)) {
        const nationalNumber = cleaned.slice(code.length);
        if (code === '91' && /^[6-9]\d{9}$/.test(nationalNumber)) {
          return {
            e164: `+91${nationalNumber}`,
            countryCode: '91',
            nationalNumber,
          };
        }
        if (code !== '91' && nationalNumber.length >= 6 && nationalNumber.length <= 12) {
          return {
            e164: `+${code}${nationalNumber}`,
            countryCode: code,
            nationalNumber,
          };
        }
      }
    }
  }

  return null;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Validates that a phone string conforms to the platform E.164 rules for supported countries.
 */
export function IsSupportedPhone(
  allowedCountryCodes: readonly string[] = ['91'],
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (object: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isSupportedPhone',
      target: object.constructor,
      propertyName: String(propertyName),
      constraints: [allowedCountryCodes],
      options: {
        message: (args: ValidationArguments) =>
          `${args.property} must be a valid mobile number for supported country codes (${allowedCountryCodes.join(', ')})`,
        ...validationOptions,
      },
      validator: {
        validate(value: unknown): boolean {
          return (
            typeof value === 'string' && parseAndValidatePhone(value, allowedCountryCodes) !== null
          );
        },
      },
    });
  };
}
