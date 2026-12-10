import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole, UserStatus } from '@maritime/db';
import {
  AcceptAdminInviteDto,
  AdminInviteRoleDto,
  AdminLoginStartDto,
  AdminLoginVerifyOtpDto,
  AdminTotpVerifyDto,
  AuthChannelDto,
  CreateAdminInviteDto,
  LoginWithPasswordDto,
  LogoutDeviceDto,
  ReasonBodyDto,
  RefreshSessionDto,
  SelfRegisterRoleDto,
  SetPasswordDto,
  StartLinkIdentifierDto,
  StartLoginOtpDto,
  StartRegistrationOtpDto,
  VerifyLinkIdentifierDto,
  VerifyLoginOtpDto,
  VerifyRegistrationOtpDto,
} from '@maritime/validation';
import { ResponseMetaDto } from '../../health/dto/health-response.dto';

export class ApiStartRegistrationOtpDto extends StartRegistrationOtpDto {
  @ApiProperty({ enum: AuthChannelDto, example: AuthChannelDto.EMAIL })
  declare channel: AuthChannelDto;

  @ApiPropertyOptional({ example: 'seafarer@example.com' })
  declare email?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  declare phone?: string;

  @ApiProperty({ enum: SelfRegisterRoleDto, example: SelfRegisterRoleDto.APPLICANT })
  declare role: SelfRegisterRoleDto;

  @ApiPropertyOptional({ example: 'Sea@123' })
  declare password?: string;

  @ApiProperty({ type: Boolean, example: true })
  declare acceptTerms: boolean;

  @ApiProperty({ type: Boolean, example: true })
  declare acceptRecruiterVisibility: boolean;

  @ApiPropertyOptional({ example: '2026-12-v1' })
  declare consentVersion?: string;
}

export class ApiVerifyRegistrationOtpDto extends VerifyRegistrationOtpDto {
  @ApiProperty({ enum: AuthChannelDto, example: AuthChannelDto.EMAIL })
  declare channel: AuthChannelDto;

  @ApiPropertyOptional({ example: 'seafarer@example.com' })
  declare email?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  declare phone?: string;

  @ApiProperty({ type: String, example: '123456' })
  declare code: string;
}

export class ApiStartLoginOtpDto extends StartLoginOtpDto {
  @ApiProperty({ enum: AuthChannelDto, example: AuthChannelDto.EMAIL })
  declare channel: AuthChannelDto;

  @ApiPropertyOptional({ example: 'seafarer@example.com' })
  declare email?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  declare phone?: string;
}

export class ApiVerifyLoginOtpDto extends VerifyLoginOtpDto {
  @ApiProperty({ enum: AuthChannelDto, example: AuthChannelDto.EMAIL })
  declare channel: AuthChannelDto;

  @ApiPropertyOptional({ example: 'seafarer@example.com' })
  declare email?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  declare phone?: string;

  @ApiProperty({ type: String, example: '123456' })
  declare code: string;
}

export class ApiLoginWithPasswordDto extends LoginWithPasswordDto {
  @ApiProperty({ enum: AuthChannelDto, example: AuthChannelDto.EMAIL })
  declare channel: AuthChannelDto;

  @ApiPropertyOptional({ example: 'seafarer@example.com' })
  declare email?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  declare phone?: string;

  @ApiProperty({ type: String, example: 'Sea@123' })
  declare password: string;
}

export class ApiRefreshSessionDto extends RefreshSessionDto {
  @ApiPropertyOptional({ type: String })
  declare refreshToken?: string;
}

export class ApiLogoutDeviceDto extends LogoutDeviceDto {
  @ApiPropertyOptional({ type: String })
  declare sessionId?: string;
}

export class ApiStartLinkIdentifierDto extends StartLinkIdentifierDto {
  @ApiProperty({ enum: AuthChannelDto, example: AuthChannelDto.PHONE })
  declare channel: AuthChannelDto;

  @ApiPropertyOptional({ example: 'seafarer@example.com' })
  declare email?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  declare phone?: string;
}

export class ApiVerifyLinkIdentifierDto extends VerifyLinkIdentifierDto {
  @ApiProperty({ enum: AuthChannelDto, example: AuthChannelDto.PHONE })
  declare channel: AuthChannelDto;

  @ApiPropertyOptional({ example: 'seafarer@example.com' })
  declare email?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  declare phone?: string;

  @ApiProperty({ type: String, example: '123456' })
  declare code: string;
}

export class ApiSetPasswordDto extends SetPasswordDto {
  @ApiProperty({ type: String, example: 'Sea@123' })
  declare password: string;
}

export class ApiAdminLoginStartDto extends AdminLoginStartDto {
  @ApiProperty({ type: String, example: 'admin@maritime.example' })
  declare email: string;

  @ApiProperty({ type: String, example: 'Admin@123' })
  declare password: string;
}

export class ApiAdminLoginVerifyOtpDto extends AdminLoginVerifyOtpDto {
  @ApiProperty({ type: String, example: 'admin@maritime.example' })
  declare email: string;

  @ApiProperty({ type: String, example: '123456' })
  declare code: string;
}

export class ApiAdminTotpVerifyDto extends AdminTotpVerifyDto {
  @ApiProperty({ type: String })
  declare challengeToken: string;

  @ApiPropertyOptional({ type: String, example: '123456' })
  declare totpCode?: string;

  @ApiPropertyOptional({ type: String, example: 'ABCD-1234' })
  declare recoveryCode?: string;
}

export class ApiCreateAdminInviteDto extends CreateAdminInviteDto {
  @ApiProperty({ type: String, example: 'verifier@maritime.example' })
  declare email: string;

  @ApiProperty({ enum: AdminInviteRoleDto, example: AdminInviteRoleDto.VERIFICATION_OFFICER })
  declare role: AdminInviteRoleDto;
}

export class ApiAcceptAdminInviteDto extends AcceptAdminInviteDto {
  @ApiProperty({ type: String })
  declare token: string;

  @ApiProperty({ type: String, example: 'Admin@123' })
  declare password: string;
}

export class ApiReasonBodyDto extends ReasonBodyDto {
  @ApiProperty({ type: String, example: 'Security policy violation' })
  declare reason: string;
}

export class CsrfTokenDto {
  @ApiProperty({ type: String })
  csrfToken!: string;
}

export class CsrfEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => CsrfTokenDto })
  data!: CsrfTokenDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class OtpIssuedDto {
  @ApiProperty({ type: String })
  otpId!: string;

  @ApiProperty({ type: String, enum: ['EMAIL', 'PHONE'] })
  channel!: 'EMAIL' | 'PHONE';

  @ApiProperty({ type: String, example: 'se***@example.com' })
  maskedTarget!: string;

  @ApiProperty({ type: String })
  expiresAt!: string;

  @ApiProperty({ type: Number, example: 60 })
  resendCooldownSeconds!: number;
}

export class OtpIssuedEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => OtpIssuedDto })
  data!: OtpIssuedDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class AuthUserDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ enum: UserRole })
  role!: UserRole;

  @ApiProperty({ type: String, nullable: true })
  email!: string | null;

  @ApiProperty({ type: String, nullable: true })
  phone!: string | null;

  @ApiProperty({ type: String, nullable: true })
  emailVerifiedAt!: string | null;

  @ApiProperty({ type: String, nullable: true })
  phoneVerifiedAt!: string | null;

  @ApiProperty({ type: Boolean })
  hasPassword!: boolean;

  @ApiProperty({ enum: UserStatus })
  status!: UserStatus;
}

export class AuthTokensDto {
  @ApiProperty({ type: String })
  sessionId!: string;

  @ApiProperty({ type: String })
  accessToken!: string;

  @ApiProperty({ type: String })
  refreshToken!: string;

  @ApiProperty({ type: String })
  expiresAt!: string;
}

export class AuthSessionPayloadDto {
  @ApiProperty({ type: () => AuthUserDto })
  user!: AuthUserDto;

  @ApiProperty({ type: () => AuthTokensDto })
  tokens!: AuthTokensDto;
}

export class AuthSessionEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => AuthSessionPayloadDto })
  data!: AuthSessionPayloadDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class ActiveSessionDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  deviceId!: string;

  @ApiProperty({ type: String, nullable: true })
  deviceName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  ipAddress!: string | null;

  @ApiProperty({ type: Boolean })
  isAdminSession!: boolean;

  @ApiProperty({ type: String })
  lastActivityAt!: string;

  @ApiProperty({ type: String })
  expiresAt!: string;

  @ApiProperty({ type: String })
  createdAt!: string;
}

export class MePayloadDto {
  @ApiProperty({ type: () => AuthUserDto })
  user!: AuthUserDto;

  @ApiProperty({ type: () => [ActiveSessionDto] })
  sessions!: ActiveSessionDto[];
}

export class MeEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => MePayloadDto })
  data!: MePayloadDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class LogoutResultDto {
  @ApiProperty({ type: Boolean, example: true })
  loggedOut!: boolean;

  @ApiPropertyOptional({ type: Number })
  revokedCount?: number;
}

export class LogoutEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => LogoutResultDto })
  data!: LogoutResultDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}
