import { IsEmail, IsIn, IsNotEmpty, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';
import { TrimString } from './env-schemas';

export const COMPANY_DOC_MAX_BYTES = 10 * 1024 * 1024;
export const ALLOWED_COMPANY_DOC_MIMES = ['application/pdf', 'image/jpeg', 'image/png'] as const;

export const COMPANY_MEMBER_ROLE_VALUES = ['COMPANY_ADMIN', 'RECRUITER'] as const;
export const VERIFICATION_DECISION_VALUES = ['APPROVE', 'REJECT'] as const;

export const FREE_EMAIL_DOMAINS = new Set<string>([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
  'zoho.com',
  'rediffmail.com',
  'yandex.com',
]);

export interface DomainEvaluationResult {
  websiteHost: string;
  emailDomain: string;
  isFreeEmail: boolean;
  domainMatched: boolean;
  requiresExtraProof: boolean;
}

export function evaluateCompanyEmailDomain(
  website: string,
  businessEmail: string,
): DomainEvaluationResult {
  const url = new URL(website);
  const websiteHost = url.hostname.toLowerCase().replace(/^www\./, '');
  const emailParts = businessEmail.trim().toLowerCase().split('@');
  const emailDomain = (emailParts[1] ?? '').trim();

  const isFreeEmail = FREE_EMAIL_DOMAINS.has(emailDomain);
  const domainMatched =
    emailDomain.length > 0 &&
    (emailDomain === websiteHost || emailDomain.endsWith(`.${websiteHost}`));

  return {
    websiteHost,
    emailDomain,
    isFreeEmail,
    domainMatched,
    requiresExtraProof: isFreeEmail,
  };
}

export class CreateCompanyDto {
  @TrimString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  legalName!: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  registrationNumber!: string;

  @TrimString()
  @IsUrl({ require_protocol: true, protocols: ['http', 'https'], require_tld: false })
  @IsNotEmpty()
  @MaxLength(255)
  website!: string;

  @TrimString()
  @IsEmail()
  @MaxLength(160)
  businessEmail!: string;
}

export class UploadCompanyDocDto {
  @TrimString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  fileName!: string;

  @TrimString()
  @IsIn(ALLOWED_COMPANY_DOC_MIMES)
  mimeType!: (typeof ALLOWED_COMPANY_DOC_MIMES)[number];

  @TrimString()
  @IsString()
  @IsNotEmpty()
  contentBase64!: string;
}

export class InviteRecruiterDto {
  @TrimString()
  @IsEmail()
  @MaxLength(160)
  email!: string;

  @IsIn(COMPANY_MEMBER_ROLE_VALUES)
  memberRole: (typeof COMPANY_MEMBER_ROLE_VALUES)[number] = 'RECRUITER';
}

export class AcceptRecruiterInviteDto {
  @TrimString()
  @IsString()
  @MinLength(16)
  @MaxLength(256)
  token!: string;
}

export class VerifyCompanyDecisionDto {
  @IsIn(VERIFICATION_DECISION_VALUES)
  decision!: (typeof VERIFICATION_DECISION_VALUES)[number];

  @TrimString()
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}
