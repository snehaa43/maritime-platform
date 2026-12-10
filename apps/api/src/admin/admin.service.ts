import { Inject, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { CompanyVerificationStatus, type Prisma } from '@maritime/db';
import {
  type AdminAuditLogQueryDto,
  type AdminCompanyQueryDto,
  type AdminUserQueryDto,
  type VerifyCompanyDecisionDto,
} from '@maritime/validation';
import { AuditService } from '../audit/audit.service';
import { type AuthenticatedPrincipal } from '../auth/decorators/current-user.decorator';
import { type OtpRequestContext } from '../auth/services/otp.service';
import { PrismaService } from '../prisma/prisma.service';
import { type IStorageProvider, STORAGE_PROVIDER } from '../storage/storage-provider.interface';
import { type AdminAuditLogListDataDto } from './dto/admin-portal-swagger.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly auditService: AuditService,
    @Optional() @Inject(STORAGE_PROVIDER) private readonly storageProvider?: IStorageProvider,
  ) {}

  async listAuditLogs(
    actor: AuthenticatedPrincipal,
    query: AdminAuditLogQueryDto,
    context: OtpRequestContext,
  ): Promise<AdminAuditLogListDataDto> {
    const where: Prisma.AuditLogWhereInput = {};
    if (query.actorUserId) where.actorUserId = query.actorUserId;
    if (query.action) where.action = { contains: query.action, mode: 'insensitive' };
    if (query.resource) where.resource = { contains: query.resource, mode: 'insensitive' };
    if (query.targetId) where.targetId = query.targetId;
    if (query.from || query.to) {
      where.createdAt = {
        ...(query.from ? { gte: new Date(query.from) } : {}),
        ...(query.to ? { lte: new Date(`${query.to.slice(0, 10)}T23:59:59.999Z`) } : {}),
      };
    }
    if (query.search) {
      where.OR = [
        { action: { contains: query.search, mode: 'insensitive' } },
        { resource: { contains: query.search, mode: 'insensitive' } },
        { targetId: { contains: query.search, mode: 'insensitive' } },
        { ipAddress: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    await this.auditService.log({
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: 'ADMIN_AUDIT_LOG_VIEWED',
      resource: 'audit_logs',
      afterData: {
        page: query.page,
        limit: query.limit,
        filters: {
          actorUserId: query.actorUserId ?? null,
          action: query.action ?? null,
          resource: query.resource ?? null,
        },
      },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    const [total, logs] = await Promise.all([
      this.prismaService.db.auditLog.count({ where }),
      this.prismaService.db.auditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip,
        take: query.limit,
        include: {
          actor: { select: { email: true } },
        },
      }),
    ]);

    return {
      items: logs.map((entry) => ({
        id: entry.id,
        actorUserId: entry.actorUserId,
        actorEmail: entry.actor?.email ?? null,
        actorRole: entry.actorRole,
        action: entry.action,
        resource: entry.resource,
        targetId: entry.targetId,
        beforeData: entry.beforeData,
        afterData: entry.afterData,
        ipAddress: entry.ipAddress,
        requestId: entry.requestId,
        createdAt: entry.createdAt.toISOString(),
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async listUsers(
    actor: AuthenticatedPrincipal,
    query: AdminUserQueryDto,
    context: OtpRequestContext,
  ) {
    const where: Prisma.UserWhereInput = {};
    if (query.role) where.role = query.role;
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { email: { contains: query.search, mode: 'insensitive' } },
        { phone: { contains: query.search, mode: 'insensitive' } },
        { applicantProfile: { fullName: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [total, users] = await Promise.all([
      this.prismaService.db.user.count({ where }),
      this.prismaService.db.user.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip,
        take: query.limit,
        select: {
          id: true,
          role: true,
          email: true,
          phone: true,
          status: true,
          totpEnabledAt: true,
          createdAt: true,
          applicantProfile: { select: { fullName: true } },
        },
      }),
    ]);

    await this.auditService.log({
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: 'ADMIN_USER_LIST_VIEWED',
      resource: 'users',
      afterData: { page: query.page, limit: query.limit, total },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      items: users.map((u) => ({
        id: u.id,
        role: u.role,
        email: u.email,
        phone: u.phone,
        status: u.status,
        totpEnabled: Boolean(u.totpEnabledAt),
        applicantName: u.applicantProfile?.fullName ?? null,
        createdAt: u.createdAt.toISOString(),
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getUserDetail(
    actor: AuthenticatedPrincipal,
    targetUserId: string,
    context: OtpRequestContext,
  ) {
    const user = await this.prismaService.db.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        role: true,
        email: true,
        phone: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        status: true,
        totpEnabledAt: true,
        createdAt: true,
        applicantProfile: {
          select: {
            id: true,
            fullName: true,
            isStudent: true,
            nationality: true,
            department: { select: { name: true } },
            rank: { select: { name: true } },
            _count: { select: { seaServices: true } },
          },
        },
        _count: {
          select: {
            sessions: {
              where: { revokedAt: null, expiresAt: { gt: new Date() } },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'User not found.' });
    }

    await this.auditService.log({
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: 'ADMIN_USER_DETAIL_VIEWED',
      resource: 'users',
      targetId: targetUserId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      id: user.id,
      role: user.role,
      email: user.email,
      phone: user.phone,
      emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
      phoneVerifiedAt: user.phoneVerifiedAt ? user.phoneVerifiedAt.toISOString() : null,
      status: user.status,
      totpEnabled: Boolean(user.totpEnabledAt),
      totpEnabledAt: user.totpEnabledAt ? user.totpEnabledAt.toISOString() : null,
      activeSessionCount: user._count.sessions,
      applicantProfile: user.applicantProfile
        ? {
            profileId: user.applicantProfile.id,
            fullName: user.applicantProfile.fullName,
            isStudent: user.applicantProfile.isStudent,
            nationality: user.applicantProfile.nationality,
            departmentName: user.applicantProfile.department?.name ?? null,
            rankName: user.applicantProfile.rank?.name ?? null,
            seaServiceCount: user.applicantProfile._count.seaServices,
          }
        : null,
      createdAt: user.createdAt.toISOString(),
    };
  }

  async listCompanies(
    actor: AuthenticatedPrincipal,
    query: AdminCompanyQueryDto,
    context: OtpRequestContext,
  ) {
    const where: Prisma.CompanyWhereInput = {};
    if (query.verificationStatus) {
      where.verificationStatus = query.verificationStatus;
    }
    if (query.search) {
      where.OR = [
        { legalName: { contains: query.search, mode: 'insensitive' } },
        { registrationNumber: { contains: query.search, mode: 'insensitive' } },
        { businessEmail: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [total, companies] = await Promise.all([
      this.prismaService.db.company.count({ where }),
      this.prismaService.db.company.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip,
        take: query.limit,
      }),
    ]);

    await this.auditService.log({
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: 'ADMIN_COMPANY_LIST_VIEWED',
      resource: 'companies',
      afterData: { page: query.page, limit: query.limit, total },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      items: companies.map((c) => ({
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
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getCompanyDetail(
    actor: AuthenticatedPrincipal,
    companyId: string,
    context: OtpRequestContext,
  ) {
    const company = await this.prismaService.db.company.findUnique({ where: { id: companyId } });
    if (!company) {
      throw new NotFoundException({ code: 'COMPANY_NOT_FOUND', message: 'Company not found.' });
    }

    await this.auditService.log({
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: 'ADMIN_COMPANY_DETAIL_VIEWED',
      resource: 'companies',
      targetId: companyId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      id: company.id,
      legalName: company.legalName,
      registrationNumber: company.registrationNumber,
      website: company.website,
      businessEmail: company.businessEmail,
      verificationStatus: company.verificationStatus,
      requiresExtraProof: company.requiresExtraProof,
      verifiedAt: company.verifiedAt ? company.verifiedAt.toISOString() : null,
      rejectionReason: company.rejectionReason,
      createdAt: company.createdAt.toISOString(),
    };
  }

  async listVerificationQueue(
    actor: AuthenticatedPrincipal,
    status: CompanyVerificationStatus | undefined,
    context: OtpRequestContext,
  ) {
    const targetStatus = status ?? CompanyVerificationStatus.PENDING;
    const companies = await this.prismaService.db.company.findMany({
      where: { verificationStatus: targetStatus },
      orderBy: [{ createdAt: 'asc' }],
      include: {
        documents: { orderBy: { createdAt: 'desc' } },
      },
    });

    await this.auditService.log({
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: 'ADMIN_VERIFICATION_QUEUE_VIEWED',
      resource: 'companies',
      afterData: { status: targetStatus, count: companies.length },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    const items = await Promise.all(
      companies.map(async (c) => ({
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
        documents: await Promise.all(
          c.documents.map(async (doc) => ({
            id: doc.id,
            fileName: doc.fileName,
            mimeType: doc.mimeType,
            sizeBytes: doc.sizeBytes,
            signedUrl: this.storageProvider
              ? await this.storageProvider.getSignedDownloadUrl({
                  key: doc.storageKey,
                  expiresInSeconds: 300,
                  fileName: doc.fileName,
                })
              : '',
            createdAt: doc.createdAt.toISOString(),
          })),
        ),
      })),
    );

    return { items };
  }

  async decideCompanyVerification(
    actor: AuthenticatedPrincipal,
    companyId: string,
    dto: VerifyCompanyDecisionDto,
    context: OtpRequestContext,
  ) {
    const existing = await this.prismaService.db.company.findUnique({ where: { id: companyId } });
    if (!existing) {
      throw new NotFoundException({ code: 'COMPANY_NOT_FOUND', message: 'Company not found.' });
    }

    const approved = dto.decision === 'APPROVE';
    const nextStatus = approved
      ? CompanyVerificationStatus.VERIFIED
      : CompanyVerificationStatus.REJECTED;

    const updated = await this.prismaService.db.company.update({
      where: { id: companyId },
      data: {
        verificationStatus: nextStatus,
        verifiedAt: approved ? new Date() : null,
        rejectionReason: approved ? null : dto.reason.trim(),
      },
    });

    await this.auditService.log({
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: approved ? 'ADMIN_COMPANY_VERIFIED' : 'ADMIN_COMPANY_REJECTED',
      resource: 'companies',
      targetId: companyId,
      beforeData: {
        verificationStatus: existing.verificationStatus,
        rejectionReason: existing.rejectionReason,
      },
      afterData: {
        verificationStatus: updated.verificationStatus,
        rejectionReason: updated.rejectionReason,
        reason: dto.reason.trim(),
      },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      id: updated.id,
      legalName: updated.legalName,
      registrationNumber: updated.registrationNumber,
      website: updated.website,
      businessEmail: updated.businessEmail,
      verificationStatus: updated.verificationStatus,
      requiresExtraProof: updated.requiresExtraProof,
      verifiedAt: updated.verifiedAt ? updated.verifiedAt.toISOString() : null,
      rejectionReason: updated.rejectionReason,
      createdAt: updated.createdAt.toISOString(),
    };
  }
}
