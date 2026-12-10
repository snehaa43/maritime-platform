import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  ValidateIf,
} from 'class-validator';
import { IsPlatformPassword, IsSupportedPhone } from './auth-validators';
import { TrimString } from './env-schemas';

export enum AuthChannelDto {
  EMAIL = 'EMAIL',
  PHONE = 'PHONE',
}

export enum SelfRegisterRoleDto {
  APPLICANT = 'APPLICANT',
  RECRUITER = 'RECRUITER',
}

export enum AdminInviteRoleDto {
  SUPER_ADMIN = 'SUPER_ADMIN',
  VERIFICATION_OFFICER = 'VERIFICATION_OFFICER',
  SUPPORT_AGENT = 'SUPPORT_AGENT',
  FINANCE = 'FINANCE',
}

export const CURRENT_LEGAL_CONSENT_VERSION = '2026-12-v1';

export class StartRegistrationOtpDto {
  @IsEnum(AuthChannelDto)
  channel!: AuthChannelDto;

  @ValidateIf((o: StartRegistrationOtpDto) => o.channel === AuthChannelDto.EMAIL)
  @TrimString()
  @IsEmail()
  email?: string;

  @ValidateIf((o: StartRegistrationOtpDto) => o.channel === AuthChannelDto.PHONE)
  @TrimString()
  @IsSupportedPhone(['91'])
  phone?: string;

  @IsEnum(SelfRegisterRoleDto)
  role!: SelfRegisterRoleDto;

  @IsOptional()
  @IsString()
  @IsPlatformPassword()
  password?: string;

  @IsBoolean()
  acceptTerms!: boolean;

  @IsBoolean()
  acceptRecruiterVisibility!: boolean;

  @IsOptional()
  @TrimString()
  @IsString()
  @IsNotEmpty()
  consentVersion?: string;
}

export class VerifyRegistrationOtpDto {
  @IsEnum(AuthChannelDto)
  channel!: AuthChannelDto;

  @ValidateIf((o: VerifyRegistrationOtpDto) => o.channel === AuthChannelDto.EMAIL)
  @TrimString()
  @IsEmail()
  email?: string;

  @ValidateIf((o: VerifyRegistrationOtpDto) => o.channel === AuthChannelDto.PHONE)
  @TrimString()
  @IsSupportedPhone(['91'])
  phone?: string;

  @TrimString()
  @IsString()
  @Matches(/^\d{6}$/, { message: 'code must be a 6-digit numeric OTP' })
  code!: string;
}

export class StartLoginOtpDto {
  @IsEnum(AuthChannelDto)
  channel!: AuthChannelDto;

  @ValidateIf((o: StartLoginOtpDto) => o.channel === AuthChannelDto.EMAIL)
  @TrimString()
  @IsEmail()
  email?: string;

  @ValidateIf((o: StartLoginOtpDto) => o.channel === AuthChannelDto.PHONE)
  @TrimString()
  @IsSupportedPhone(['91'])
  phone?: string;
}

export class VerifyLoginOtpDto {
  @IsEnum(AuthChannelDto)
  channel!: AuthChannelDto;

  @ValidateIf((o: VerifyLoginOtpDto) => o.channel === AuthChannelDto.EMAIL)
  @TrimString()
  @IsEmail()
  email?: string;

  @ValidateIf((o: VerifyLoginOtpDto) => o.channel === AuthChannelDto.PHONE)
  @TrimString()
  @IsSupportedPhone(['91'])
  phone?: string;

  @TrimString()
  @IsString()
  @Matches(/^\d{6}$/, { message: 'code must be a 6-digit numeric OTP' })
  code!: string;
}

export class LoginWithPasswordDto {
  @IsEnum(AuthChannelDto)
  channel!: AuthChannelDto;

  @ValidateIf((o: LoginWithPasswordDto) => o.channel === AuthChannelDto.EMAIL)
  @TrimString()
  @IsEmail()
  email?: string;

  @ValidateIf((o: LoginWithPasswordDto) => o.channel === AuthChannelDto.PHONE)
  @TrimString()
  @IsSupportedPhone(['91'])
  phone?: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class RefreshSessionDto {
  @IsOptional()
  @TrimString()
  @IsString()
  @IsNotEmpty()
  refreshToken?: string;
}

export class LogoutDeviceDto {
  @IsOptional()
  @TrimString()
  @IsString()
  @IsNotEmpty()
  sessionId?: string;
}

export class StartLinkIdentifierDto {
  @IsEnum(AuthChannelDto)
  channel!: AuthChannelDto;

  @ValidateIf((o: StartLinkIdentifierDto) => o.channel === AuthChannelDto.EMAIL)
  @TrimString()
  @IsEmail()
  email?: string;

  @ValidateIf((o: StartLinkIdentifierDto) => o.channel === AuthChannelDto.PHONE)
  @TrimString()
  @IsSupportedPhone(['91'])
  phone?: string;
}

export class VerifyLinkIdentifierDto {
  @IsEnum(AuthChannelDto)
  channel!: AuthChannelDto;

  @ValidateIf((o: VerifyLinkIdentifierDto) => o.channel === AuthChannelDto.EMAIL)
  @TrimString()
  @IsEmail()
  email?: string;

  @ValidateIf((o: VerifyLinkIdentifierDto) => o.channel === AuthChannelDto.PHONE)
  @TrimString()
  @IsSupportedPhone(['91'])
  phone?: string;

  @TrimString()
  @IsString()
  @Matches(/^\d{6}$/, { message: 'code must be a 6-digit numeric OTP' })
  code!: string;
}

export class SetPasswordDto {
  @IsString()
  @IsPlatformPassword()
  password!: string;
}

export class AdminLoginStartDto {
  @TrimString()
  @IsEmail()
  email!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class AdminLoginVerifyOtpDto {
  @TrimString()
  @IsEmail()
  email!: string;

  @TrimString()
  @IsString()
  @Matches(/^\d{6}$/, { message: 'code must be a 6-digit numeric OTP' })
  code!: string;
}

export class AdminTotpVerifyDto {
  @TrimString()
  @IsString()
  @IsNotEmpty()
  challengeToken!: string;

  @ValidateIf((o: AdminTotpVerifyDto) => !o.recoveryCode)
  @TrimString()
  @IsString()
  @Matches(/^\d{6}$/, { message: 'totpCode must be a 6-digit authenticator code' })
  totpCode?: string;

  @ValidateIf((o: AdminTotpVerifyDto) => !o.totpCode)
  @TrimString()
  @IsString()
  @Length(8, 32)
  recoveryCode?: string;
}

export class CreateAdminInviteDto {
  @TrimString()
  @IsEmail()
  email!: string;

  @IsEnum(AdminInviteRoleDto)
  role!: AdminInviteRoleDto;
}

export class AcceptAdminInviteDto {
  @TrimString()
  @IsString()
  @IsNotEmpty()
  token!: string;

  @IsString()
  @IsPlatformPassword()
  password!: string;
}

export class ReasonBodyDto {
  @TrimString()
  @IsString()
  @IsNotEmpty()
  @Length(3, 500)
  reason!: string;
}
