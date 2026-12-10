import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CompanyMemberRole, CompanyVerificationStatus } from '@maritime/db';
import {
  ALLOWED_COMPANY_DOC_MIMES,
  AcceptRecruiterInviteDto,
  COMPANY_MEMBER_ROLE_VALUES,
  CreateCompanyDto,
  InviteRecruiterDto,
  UploadCompanyDocDto,
  VERIFICATION_DECISION_VALUES,
  VerifyCompanyDecisionDto,
} from '@maritime/validation';
import { ResponseMetaDto } from '../../health/dto/health-response.dto';

export class ApiCreateCompanyDto extends CreateCompanyDto {
  @ApiProperty({ type: String, example: 'Pacific Shipping Lines Pvt Ltd' })
  declare legalName: string;

  @ApiProperty({ type: String, example: 'CIN-U61100MH2020PTC123456' })
  declare registrationNumber: string;

  @ApiProperty({ type: String, example: 'https://pacificshipping.example.com' })
  declare website: string;

  @ApiProperty({ type: String, example: 'crewing@pacificshipping.example.com' })
  declare businessEmail: string;
}

export class ApiUploadCompanyDocDto extends UploadCompanyDocDto {
  @ApiProperty({ type: String, example: 'incorporation-certificate.pdf' })
  declare fileName: string;

  @ApiProperty({ enum: ALLOWED_COMPANY_DOC_MIMES, example: 'application/pdf' })
  declare mimeType: (typeof ALLOWED_COMPANY_DOC_MIMES)[number];

  @ApiProperty({ type: String, description: 'Base64 encoded file payload (max 10 MB decoded)' })
  declare contentBase64: string;
}

export class ApiInviteRecruiterDto extends InviteRecruiterDto {
  @ApiProperty({ type: String, example: 'recruiter2@pacificshipping.example.com' })
  declare email: string;

  @ApiProperty({ enum: COMPANY_MEMBER_ROLE_VALUES, example: 'RECRUITER' })
  declare memberRole: (typeof COMPANY_MEMBER_ROLE_VALUES)[number];
}

export class ApiAcceptRecruiterInviteDto extends AcceptRecruiterInviteDto {
  @ApiProperty({ type: String })
  declare token: string;
}

export class ApiVerifyCompanyDecisionDto extends VerifyCompanyDecisionDto {
  @ApiProperty({ enum: VERIFICATION_DECISION_VALUES, example: 'APPROVE' })
  declare decision: (typeof VERIFICATION_DECISION_VALUES)[number];

  @ApiProperty({ type: String, example: 'Corporate registration certificate verified.' })
  declare reason: string;
}

export class CompanyDocumentViewDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  fileName!: string;

  @ApiProperty({ type: String })
  mimeType!: string;

  @ApiProperty({ type: Number })
  sizeBytes!: number;

  @ApiProperty({ type: String })
  signedUrl!: string;

  @ApiProperty({ type: String })
  createdAt!: string;
}

export class CompanyMemberViewDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  userId!: string;

  @ApiProperty({ type: String, nullable: true })
  email!: string | null;

  @ApiProperty({ enum: CompanyMemberRole })
  memberRole!: CompanyMemberRole;

  @ApiProperty({ type: String })
  createdAt!: string;
}

export class CompanyPendingInviteViewDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  email!: string;

  @ApiProperty({ enum: CompanyMemberRole })
  memberRole!: CompanyMemberRole;

  @ApiProperty({ type: String })
  expiresAt!: string;
}

export class CompanyViewDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  legalName!: string;

  @ApiProperty({ type: String })
  registrationNumber!: string;

  @ApiProperty({ type: String })
  website!: string;

  @ApiProperty({ type: String })
  businessEmail!: string;

  @ApiProperty({ enum: CompanyVerificationStatus })
  verificationStatus!: CompanyVerificationStatus;

  @ApiProperty({ type: Boolean })
  requiresExtraProof!: boolean;

  @ApiProperty({ type: String, nullable: true })
  verifiedAt!: string | null;

  @ApiProperty({ type: String, nullable: true })
  rejectionReason!: string | null;

  @ApiProperty({ type: String })
  createdAt!: string;

  @ApiPropertyOptional({ enum: CompanyMemberRole })
  myMemberRole?: CompanyMemberRole;

  @ApiProperty({ type: () => [CompanyDocumentViewDto] })
  documents!: CompanyDocumentViewDto[];

  @ApiProperty({ type: () => [CompanyMemberViewDto] })
  members!: CompanyMemberViewDto[];

  @ApiProperty({ type: () => [CompanyPendingInviteViewDto] })
  pendingInvites!: CompanyPendingInviteViewDto[];
}

export class MyCompanyResponseDataDto {
  @ApiProperty({ type: () => CompanyViewDto, nullable: true })
  company!: CompanyViewDto | null;
}

export class MyCompanyEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => MyCompanyResponseDataDto })
  data!: MyCompanyResponseDataDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class CompanyDocumentEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => CompanyDocumentViewDto })
  data!: CompanyDocumentViewDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class RecruiterInviteCreatedDataDto {
  @ApiProperty({ type: String })
  inviteId!: string;

  @ApiProperty({ type: String })
  email!: string;

  @ApiProperty({ enum: CompanyMemberRole })
  memberRole!: CompanyMemberRole;

  @ApiProperty({ type: String })
  expiresAt!: string;
}

export class RecruiterInviteCreatedEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => RecruiterInviteCreatedDataDto })
  data!: RecruiterInviteCreatedDataDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class VerifiedCompanyProbeDataDto {
  @ApiProperty({ type: Boolean, example: true })
  verified!: boolean;

  @ApiProperty({ type: String })
  companyId!: string;

  @ApiProperty({ type: String })
  legalName!: string;

  @ApiProperty({ enum: CompanyMemberRole })
  memberRole!: CompanyMemberRole;
}

export class VerifiedCompanyProbeEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => VerifiedCompanyProbeDataDto })
  data!: VerifiedCompanyProbeDataDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class AdminVerificationCompanyDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  legalName!: string;

  @ApiProperty({ type: String })
  registrationNumber!: string;

  @ApiProperty({ type: String })
  website!: string;

  @ApiProperty({ type: String })
  businessEmail!: string;

  @ApiProperty({ enum: CompanyVerificationStatus })
  verificationStatus!: CompanyVerificationStatus;

  @ApiProperty({ type: Boolean })
  requiresExtraProof!: boolean;

  @ApiProperty({ type: String, nullable: true })
  verifiedAt!: string | null;

  @ApiProperty({ type: String, nullable: true })
  rejectionReason!: string | null;

  @ApiProperty({ type: String })
  createdAt!: string;

  @ApiProperty({ type: () => [CompanyDocumentViewDto] })
  documents!: CompanyDocumentViewDto[];
}

export class AdminVerificationQueueDataDto {
  @ApiProperty({ type: () => [AdminVerificationCompanyDto] })
  items!: AdminVerificationCompanyDto[];
}

export class AdminVerificationQueueEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => AdminVerificationQueueDataDto })
  data!: AdminVerificationQueueDataDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class PublicCompanyItemDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  legalName!: string;

  @ApiProperty({ type: String })
  website!: string;

  @ApiProperty({ enum: CompanyVerificationStatus })
  verificationStatus!: CompanyVerificationStatus;

  @ApiProperty({ type: Number })
  openJobsCount!: number;

  @ApiProperty({ type: String })
  createdAt!: string;
}

export class PublicCompanyListEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => [PublicCompanyItemDto] })
  data!: PublicCompanyItemDto[];

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}
