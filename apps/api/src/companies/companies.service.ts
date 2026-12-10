import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CompanyMemberRole, CompanyVerificationStatus, JobStatus, UserRole } from '@maritime/db';
import { recruiterInviteTemplate } from '@maritime/emails';
import {
  type AcceptRecruiterInviteDto,
  COMPANY_DOC_MAX_BYTES,
  type CreateCompanyDto,
  type InviteRecruiterDto,
  type UploadCompanyDocDto,
  evaluateCompanyEmailDomain,
  normalizeEmail,
} from '@maritime/validation';
import { AuditService } from '../audit/audit.service';
import { CryptoService } from '../auth/crypto/crypto.service';
import { type OtpRequestContext } from '../auth/services/otp.service';
import { PrismaService } from '../prisma/prisma.service';
import { EMAIL_PROVIDER, type IEmailProvider } from '../providers/email/email-provider.interface';
import { type IStorageProvider, STORAGE_PROVIDER } from '../storage/storage-provider.interface';
import { type CompanyViewDto, type PublicCompanyItemDto } from './dto/company-swagger.dto';

const INVITE_TTL_HOURS = 72;
const SIGNED_URL_TTL_SECONDS = 300;

function matchesMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  return false;
}

@Injectable()
export class CompaniesService {
  private readonly appWebUrl: string;

  constructor(
    private readonly prismaService: PrismaService,
    private readonly cryptoService: CryptoService,
    private readonly auditService: AuditService,
    configService: ConfigService,
    @Inject(EMAIL_PROVIDER) private readonly emailProvider: IEmailProvider,
    @Inject(STORAGE_PROVIDER) private readonly storageProvider: IStorageProvider,
  ) {
    this.appWebUrl = configService.getOrThrow<string>('APP_WEB_URL').replace(/\/+$/, '');
  }

  private toPrismaMemberRole(role: 'COMPANY_ADMIN' | 'RECRUITER'): CompanyMemberRole {
    return role === 'COMPANY_ADMIN' ? CompanyMemberRole.COMPANY_ADMIN : CompanyMemberRole.RECRUITER;
  }

  async createCompany(userId: string, dto: CreateCompanyDto, context: OtpRequestContext) {
    const existingMembership = await this.prismaService.db.companyMember.findUnique({
      where: { userId },
    });
    if (existingMembership) {
      throw new ConflictException({
        code: 'ALREADY_IN_COMPANY',
        message: 'Your account is already associated with a company.',
      });
    }

    const normalizedEmail = normalizeEmail(dto.businessEmail);
    const domainEval = evaluateCompanyEmailDomain(dto.website, normalizedEmail);

    if (!domainEval.isFreeEmail && !domainEval.domainMatched) {
      throw new BadRequestException({
        code: 'DOMAIN_MISMATCH',
        message: `Business email domain (${domainEval.emailDomain}) must match website domain (${domainEval.websiteHost}).`,
      });
    }

    const regExists = await this.prismaService.db.company.findUnique({
      where: { registrationNumber: dto.registrationNumber.trim() },
      select: { id: true },
    });
    if (regExists) {
      throw new ConflictException({
        code: 'COMPANY_REGISTRATION_EXISTS',
        message: 'A company with this registration number already exists.',
      });
    }

    const company = await this.prismaService.db.$transaction(async (tx) => {
      const created = await tx.company.create({
        data: {
          legalName: dto.legalName.trim(),
          registrationNumber: dto.registrationNumber.trim(),
          website: dto.website.trim(),
          businessEmail: normalizedEmail,
          verificationStatus: CompanyVerificationStatus.PENDING,
          requiresExtraProof: domainEval.requiresExtraProof,
        },
      });

      await tx.companyMember.create({
        data: {
          companyId: created.id,
          userId,
          memberRole: CompanyMemberRole.COMPANY_ADMIN,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: { role: UserRole.COMPANY_ADMIN },
      });

      return created;
    });

    await this.auditService.log({
      actorUserId: userId,
      actorRole: UserRole.COMPANY_ADMIN,
      action: 'COMPANY_CREATED',
      resource: 'companies',
      targetId: company.id,
      afterData: {
        legalName: company.legalName,
        requiresExtraProof: company.requiresExtraProof,
        verificationStatus: company.verificationStatus,
      },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return this.getMyCompany(userId);
  }

  async getMyCompany(userId: string): Promise<{ company: CompanyViewDto | null }> {
    const membership = await this.prismaService.db.companyMember.findUnique({
      where: { userId },
      include: {
        company: {
          include: {
            documents: { orderBy: { createdAt: 'desc' } },
            members: {
              include: { user: { select: { email: true } } },
              orderBy: { createdAt: 'asc' },
            },
            invites: {
              where: { acceptedAt: null, revokedAt: null },
              orderBy: { createdAt: 'desc' },
            },
          },
        },
      },
    });

    if (!membership) {
      return { company: null };
    }

    const c = membership.company;
    const documents = await Promise.all(
      c.documents.map(async (doc) => ({
        id: doc.id,
        fileName: doc.fileName,
        mimeType: doc.mimeType,
        sizeBytes: doc.sizeBytes,
        signedUrl: await this.storageProvider.getSignedDownloadUrl({
          key: doc.storageKey,
          expiresInSeconds: SIGNED_URL_TTL_SECONDS,
          fileName: doc.fileName,
        }),
        createdAt: doc.createdAt.toISOString(),
      })),
    );

    return {
      company: {
        id: c.id,
        legalName: c.legalName,
        registrationNumber: c.registrationNumber,
        website: c.website,
        businessEmail: c.businessEmail,
        verificationStatus: c.verificationStatus,
        requiresExtraProof: c.requiresExtraProof,
        verifiedAt: c.verifiedAt ? c.verifiedAt.toISOString() : null,
        rejectionReason: c.rejectionReason,
        createdAt: c.createdAt.toISOString(),
        myMemberRole: membership.memberRole,
        documents,
        members: c.members.map((m) => ({
          id: m.id,
          userId: m.userId,
          email: m.user.email,
          memberRole: m.memberRole,
          createdAt: m.createdAt.toISOString(),
        })),
        pendingInvites: c.invites.map((inv) => ({
          id: inv.id,
          email: inv.email,
          memberRole: inv.memberRole,
          expiresAt: inv.expiresAt.toISOString(),
        })),
      },
    };
  }

  async uploadRegistrationDoc(
    userId: string,
    dto: UploadCompanyDocDto,
    context: OtpRequestContext,
  ) {
    const membership = await this.prismaService.db.companyMember.findUnique({
      where: { userId },
      select: { companyId: true, memberRole: true },
    });
    if (!membership) {
      throw new ForbiddenException({
        code: 'COMPANY_MEMBERSHIP_REQUIRED',
        message: 'Create a company before uploading registration documents.',
      });
    }

    const cleanedBase64 = dto.contentBase64.replace(/^data:[^;]+;base64,/, '').trim();
    const buffer = Buffer.from(cleanedBase64, 'base64');

    if (buffer.length === 0 || buffer.length > COMPANY_DOC_MAX_BYTES) {
      throw new BadRequestException({
        code: 'INVALID_FILE_SIZE',
        message: 'Registration document must be between 1 byte and 10 MB.',
      });
    }

    if (!matchesMagicBytes(buffer, dto.mimeType)) {
      throw new BadRequestException({
        code: 'INVALID_FILE_SIGNATURE',
        message: 'File content does not match the declared PDF, JPEG, or PNG MIME type.',
      });
    }

    const safeName = dto.fileName.replace(/[^\w.-]/g, '_');
    const storageKey = `companies/${membership.companyId}/${randomUUID()}-${safeName}`;

    await this.storageProvider.putObject({
      key: storageKey,
      buffer,
      mimeType: dto.mimeType,
    });

    const created = await this.prismaService.db.companyRegistrationDoc.create({
      data: {
        companyId: membership.companyId,
        fileName: safeName,
        mimeType: dto.mimeType,
        sizeBytes: buffer.length,
        storageKey,
        uploadedByUserId: userId,
      },
    });

    await this.auditService.log({
      actorUserId: userId,
      action: 'COMPANY_DOCUMENT_UPLOADED',
      resource: 'company_registration_docs',
      targetId: created.id,
      afterData: {
        companyId: membership.companyId,
        fileName: created.fileName,
        mimeType: created.mimeType,
        sizeBytes: created.sizeBytes,
      },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      id: created.id,
      fileName: created.fileName,
      mimeType: created.mimeType,
      sizeBytes: created.sizeBytes,
      signedUrl: await this.storageProvider.getSignedDownloadUrl({
        key: created.storageKey,
        expiresInSeconds: SIGNED_URL_TTL_SECONDS,
        fileName: created.fileName,
      }),
      createdAt: created.createdAt.toISOString(),
    };
  }

  async resubmitForVerification(userId: string, context: OtpRequestContext) {
    const membership = await this.prismaService.db.companyMember.findUnique({
      where: { userId },
      include: { company: true },
    });
    if (!membership || membership.memberRole !== CompanyMemberRole.COMPANY_ADMIN) {
      throw new ForbiddenException({
        code: 'COMPANY_ADMIN_REQUIRED',
        message: 'Only a company admin can resubmit a company for verification.',
      });
    }
    if (membership.company.verificationStatus !== CompanyVerificationStatus.REJECTED) {
      throw new BadRequestException({
        code: 'NOT_REJECTED',
        message: 'Only rejected companies can be resubmitted for verification.',
      });
    }

    await this.prismaService.db.company.update({
      where: { id: membership.companyId },
      data: {
        verificationStatus: CompanyVerificationStatus.PENDING,
        rejectionReason: null,
      },
    });

    await this.auditService.log({
      actorUserId: userId,
      action: 'COMPANY_RESUBMITTED',
      resource: 'companies',
      targetId: membership.companyId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return this.getMyCompany(userId);
  }

  async inviteRecruiter(userId: string, dto: InviteRecruiterDto, context: OtpRequestContext) {
    const membership = await this.prismaService.db.companyMember.findUnique({
      where: { userId },
      include: {
        company: { select: { id: true, legalName: true } },
        user: { select: { email: true } },
      },
    });

    if (!membership || membership.memberRole !== CompanyMemberRole.COMPANY_ADMIN) {
      throw new ForbiddenException({
        code: 'COMPANY_ADMIN_REQUIRED',
        message: 'Only a company administrator can invite recruiters.',
      });
    }

    const email = normalizeEmail(dto.email);
    const existingTarget = await this.prismaService.db.user.findUnique({
      where: { email },
      include: {
        roleRef: { select: { isAdminRole: true } },
        companyMembership: { select: { companyId: true } },
      },
    });

    if (existingTarget) {
      if (existingTarget.role === UserRole.APPLICANT || existingTarget.roleRef.isAdminRole) {
        throw new ForbiddenException({
          code: 'TARGET_ROLE_INCOMPATIBLE',
          message: 'Applicant and administrator accounts cannot join a recruiter company.',
        });
      }
      if (existingTarget.companyMembership) {
        throw new ConflictException({
          code: 'TARGET_ALREADY_IN_COMPANY',
          message: 'This user already belongs to a company.',
        });
      }
    }

    const rawToken = this.cryptoService.generateRandomToken(32);
    const tokenHash = this.cryptoService.sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + INVITE_TTL_HOURS * 60 * 60 * 1000);
    const targetMemberRole = this.toPrismaMemberRole(dto.memberRole);

    const invite = await this.prismaService.db.recruiterInvite.create({
      data: {
        companyId: membership.companyId,
        email,
        memberRole: targetMemberRole,
        tokenHash,
        invitedByUserId: userId,
        expiresAt,
      },
    });

    const rendered = recruiterInviteTemplate.render({
      companyName: membership.company.legalName,
      roleLabel:
        targetMemberRole === CompanyMemberRole.COMPANY_ADMIN ? 'Company Admin' : 'Recruiter',
      invitedByEmail: membership.user.email ?? 'Company Admin',
      inviteUrl: `${this.appWebUrl}/company?inviteToken=${rawToken}`,
      expiresInHours: INVITE_TTL_HOURS,
    });

    await this.emailProvider.sendEmail({
      to: email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    await this.auditService.log({
      actorUserId: userId,
      actorRole: UserRole.COMPANY_ADMIN,
      action: 'COMPANY_RECRUITER_INVITED',
      resource: 'recruiter_invites',
      targetId: invite.id,
      afterData: { companyId: membership.companyId, email, memberRole: targetMemberRole },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      inviteId: invite.id,
      email: invite.email,
      memberRole: invite.memberRole,
      expiresAt: invite.expiresAt.toISOString(),
    };
  }

  async acceptInvite(userId: string, dto: AcceptRecruiterInviteDto, context: OtpRequestContext) {
    const user = await this.prismaService.db.user.findUnique({
      where: { id: userId },
      include: {
        roleRef: { select: { isAdminRole: true } },
        companyMembership: { select: { id: true } },
      },
    });

    if (!user) {
      throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'User not found.' });
    }
    if (user.role === UserRole.APPLICANT || user.roleRef.isAdminRole) {
      throw new ForbiddenException({
        code: 'ROLE_INCOMPATIBLE',
        message: 'Only recruiter accounts can accept company invitations.',
      });
    }
    if (user.companyMembership) {
      throw new ConflictException({
        code: 'ALREADY_IN_COMPANY',
        message: 'Your account already belongs to a company.',
      });
    }

    const tokenHash = this.cryptoService.sha256Hex(dto.token.trim());
    const invite = await this.prismaService.db.recruiterInvite.findUnique({
      where: { tokenHash },
    });

    if (!invite || invite.acceptedAt || invite.revokedAt || invite.expiresAt <= new Date()) {
      throw new BadRequestException({
        code: 'INVITE_INVALID_OR_EXPIRED',
        message: 'Company invitation token is invalid or expired.',
      });
    }

    if (!user.email || normalizeEmail(user.email) !== normalizeEmail(invite.email)) {
      throw new ForbiddenException({
        code: 'INVITE_EMAIL_MISMATCH',
        message: 'You must sign in with the invited email address to accept this invitation.',
      });
    }

    await this.prismaService.db.$transaction(async (tx) => {
      await tx.recruiterInvite.update({
        where: { id: invite.id },
        data: { acceptedAt: new Date() },
      });

      await tx.companyMember.create({
        data: {
          companyId: invite.companyId,
          userId: user.id,
          memberRole: invite.memberRole,
        },
      });

      if (invite.memberRole === CompanyMemberRole.COMPANY_ADMIN) {
        await tx.user.update({
          where: { id: user.id },
          data: { role: UserRole.COMPANY_ADMIN },
        });
      }
    });

    await this.auditService.log({
      actorUserId: user.id,
      action: 'COMPANY_INVITE_ACCEPTED',
      resource: 'company_members',
      targetId: invite.companyId,
      afterData: { memberRole: invite.memberRole },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return this.getMyCompany(user.id);
  }

  async listPublicCompanies(): Promise<PublicCompanyItemDto[]> {
    const companies = await this.prismaService.db.company.findMany({
      where: { verificationStatus: CompanyVerificationStatus.VERIFIED },
      orderBy: [{ legalName: 'asc' }],
      take: 100,
      select: {
        id: true,
        legalName: true,
        website: true,
        verificationStatus: true,
        createdAt: true,
        _count: {
          select: {
            jobs: { where: { status: JobStatus.OPEN } },
          },
        },
      },
    });

    return companies.map((company) => ({
      id: company.id,
      legalName: company.legalName,
      website: company.website,
      verificationStatus: company.verificationStatus,
      openJobsCount: company._count.jobs,
      createdAt: company.createdAt.toISOString(),
    }));
  }
}
