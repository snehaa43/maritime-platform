import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApplicantApplicationStatus,
  CompanyVerificationStatus,
  JobStatus,
  type Prisma,
  RecruiterApplicationStage,
} from '@maritime/db';
import {
  type CreateApplicationDto,
  mapRecruiterStageToApplicantStatus,
  normalizeStringList,
  type RecruiterApplicationsQueryDto,
  type UpdateApplicationStageDto,
} from '@maritime/validation';
import { PrismaService } from '../prisma/prisma.service';
import type {
  ApplicantApplicationItemDto,
  RecruiterApplicationItemDto,
  RecruiterApplicationListDataDto,
} from './dto/application-swagger.dto';

const APPLICANT_APPLICATION_INCLUDE = {
  job: {
    select: {
      id: true,
      title: true,
      location: true,
      salaryMinPaise: true,
      salaryMaxPaise: true,
      joinDate: true,
      durationMonths: true,
      company: { select: { legalName: true } },
      rank: { select: { name: true } },
      vesselType: { select: { name: true } },
    },
  },
  statusHistory: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.ApplicationInclude;

type ApplicantAppWithRelations = Prisma.ApplicationGetPayload<{
  include: typeof APPLICANT_APPLICATION_INCLUDE;
}>;

const RECRUITER_APPLICATION_INCLUDE = {
  job: {
    select: {
      id: true,
      companyId: true,
      title: true,
    },
  },
  applicant: {
    select: {
      id: true,
      email: true,
      phone: true,
      applicantProfile: {
        select: {
          fullName: true,
          isStudent: true,
          headline: true,
          nationality: true,
          expectedSalaryPaise: true,
          availabilityDate: true,
          yearsOfExperience: true,
          contactEmail: true,
          contactPhone: true,
          rank: { select: { name: true } },
          seaServices: {
            orderBy: [{ fromDate: 'desc' }, { createdAt: 'desc' }],
            select: {
              vesselName: true,
              companyName: true,
              fromDate: true,
              toDate: true,
              rank: { select: { name: true } },
              vesselType: { select: { name: true } },
            },
          },
        },
      },
    },
  },
  statusHistory: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.ApplicationInclude;

type RecruiterAppWithRelations = Prisma.ApplicationGetPayload<{
  include: typeof RECRUITER_APPLICATION_INCLUDE;
}>;

function toApplicantAppDto(app: ApplicantAppWithRelations): ApplicantApplicationItemDto {
  return {
    id: app.id,
    jobId: app.jobId,
    jobTitle: app.job.title,
    companyName: app.job.company.legalName,
    rankName: app.job.rank.name,
    vesselTypeName: app.job.vesselType.name,
    location: app.job.location,
    salaryMinPaise: app.job.salaryMinPaise,
    salaryMaxPaise: app.job.salaryMaxPaise,
    joinDate: app.job.joinDate.toISOString().slice(0, 10),
    durationMonths: app.job.durationMonths,
    applicantStatus: app.applicantStatus,
    viewed: Boolean(app.viewedAt),
    viewedAt: app.viewedAt ? app.viewedAt.toISOString() : null,
    withdrawnAt: app.withdrawnAt ? app.withdrawnAt.toISOString() : null,
    attachedDocumentLabels: app.attachedDocumentLabels,
    statusHistory: app.statusHistory.map((h) => ({
      id: h.id,
      recruiterStage: h.recruiterStage,
      applicantStatus: h.applicantStatus,
      note: h.note,
      createdAt: h.createdAt.toISOString(),
    })),
    createdAt: app.createdAt.toISOString(),
    updatedAt: app.updatedAt.toISOString(),
  };
}

function toRecruiterAppDto(app: RecruiterAppWithRelations): RecruiterApplicationItemDto {
  const profile = app.applicant.applicantProfile;
  return {
    id: app.id,
    jobId: app.jobId,
    jobTitle: app.job.title,
    recruiterStage: app.recruiterStage,
    applicantStatus: app.applicantStatus,
    attachedDocumentLabels: app.attachedDocumentLabels,
    recruiterNotes: app.recruiterNotes,
    tags: app.tags,
    viewedAt: app.viewedAt ? app.viewedAt.toISOString() : null,
    withdrawnAt: app.withdrawnAt ? app.withdrawnAt.toISOString() : null,
    applicant: {
      userId: app.applicant.id,
      fullName: profile?.fullName ?? 'Applicant',
      isStudent: profile?.isStudent ?? false,
      headline: profile?.headline ?? null,
      rankName: profile?.rank?.name ?? null,
      nationality: profile?.nationality ?? null,
      expectedSalaryPaise: profile?.expectedSalaryPaise ?? null,
      availabilityDate: profile?.availabilityDate
        ? profile.availabilityDate.toISOString().slice(0, 10)
        : null,
      yearsOfExperience: profile?.yearsOfExperience ?? null,
      contactEmail: profile?.contactEmail ?? app.applicant.email,
      contactPhone: profile?.contactPhone ?? app.applicant.phone,
    },
    seaServices: (profile?.seaServices ?? []).map((ss) => ({
      vesselName: ss.vesselName,
      vesselTypeName: ss.vesselType.name,
      rankName: ss.rank.name,
      companyName: ss.companyName,
      fromDate: ss.fromDate.toISOString().slice(0, 10),
      toDate: ss.toDate ? ss.toDate.toISOString().slice(0, 10) : null,
    })),
    statusHistory: app.statusHistory.map((h) => ({
      id: h.id,
      recruiterStage: h.recruiterStage,
      applicantStatus: h.applicantStatus,
      note: h.note,
      createdAt: h.createdAt.toISOString(),
    })),
    createdAt: app.createdAt.toISOString(),
    updatedAt: app.updatedAt.toISOString(),
  };
}

@Injectable()
export class ApplicationsService {
  constructor(private readonly prismaService: PrismaService) {}

  async applyToJob(
    applicantUserId: string,
    jobId: string,
    dto: CreateApplicationDto,
  ): Promise<ApplicantApplicationItemDto> {
    const job = await this.prismaService.db.job.findFirst({
      where: {
        id: jobId,
        status: JobStatus.OPEN,
        company: { verificationStatus: CompanyVerificationStatus.VERIFIED },
      },
      select: { id: true },
    });

    if (!job) {
      throw new NotFoundException({
        code: 'JOB_NOT_AVAILABLE',
        message: 'Open verified job posting not found.',
      });
    }

    const profile = await this.prismaService.db.applicantProfile.findUnique({
      where: { userId: applicantUserId },
      select: { id: true },
    });

    if (!profile) {
      throw new BadRequestException({
        code: 'APPLICANT_PROFILE_REQUIRED',
        message: 'Complete your applicant profile before applying for jobs.',
      });
    }

    const existing = await this.prismaService.db.application.findUnique({
      where: {
        jobId_applicantUserId: {
          jobId,
          applicantUserId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException({
        code: 'ALREADY_APPLIED',
        message: 'You have already applied to this job.',
      });
    }

    const attachedDocumentLabels = normalizeStringList(dto.attachedDocumentLabels);

    const created = await this.prismaService.db.$transaction(async (tx) => {
      const app = await tx.application.create({
        data: {
          jobId,
          applicantUserId,
          recruiterStage: RecruiterApplicationStage.NEW,
          applicantStatus: ApplicantApplicationStatus.SENT,
          attachedDocumentLabels,
          tags: [],
        },
      });

      await tx.applicationStatusHistory.create({
        data: {
          applicationId: app.id,
          recruiterStage: RecruiterApplicationStage.NEW,
          applicantStatus: ApplicantApplicationStatus.SENT,
          changedByUserId: applicantUserId,
          note: 'Application submitted via one-tap apply',
        },
      });

      return tx.application.findUniqueOrThrow({
        where: { id: app.id },
        include: APPLICANT_APPLICATION_INCLUDE,
      });
    });

    return toApplicantAppDto(created);
  }

  async listMyApplications(applicantUserId: string): Promise<ApplicantApplicationItemDto[]> {
    const items = await this.prismaService.db.application.findMany({
      where: { applicantUserId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: APPLICANT_APPLICATION_INCLUDE,
    });

    return items.map(toApplicantAppDto);
  }

  async withdrawMyApplication(
    applicantUserId: string,
    applicationId: string,
  ): Promise<ApplicantApplicationItemDto> {
    const existing = await this.prismaService.db.application.findUnique({
      where: { id: applicationId },
      include: APPLICANT_APPLICATION_INCLUDE,
    });

    if (!existing) {
      throw new NotFoundException({
        code: 'APPLICATION_NOT_FOUND',
        message: 'Application not found.',
      });
    }

    if (existing.applicantUserId !== applicantUserId) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'You do not have permission to withdraw another applicant application.',
      });
    }

    if (
      existing.applicantStatus === ApplicantApplicationStatus.WITHDRAWN ||
      existing.applicantStatus === ApplicantApplicationStatus.HIRED ||
      existing.applicantStatus === ApplicantApplicationStatus.REJECTED
    ) {
      throw new BadRequestException({
        code: 'APPLICATION_CANNOT_WITHDRAW',
        message: 'Application can no longer be withdrawn in its current state.',
      });
    }

    const updated = await this.prismaService.db.$transaction(async (tx) => {
      await tx.application.update({
        where: { id: applicationId },
        data: {
          applicantStatus: ApplicantApplicationStatus.WITHDRAWN,
          withdrawnAt: new Date(),
        },
      });

      await tx.applicationStatusHistory.create({
        data: {
          applicationId,
          recruiterStage: existing.recruiterStage,
          applicantStatus: ApplicantApplicationStatus.WITHDRAWN,
          changedByUserId: applicantUserId,
          note: 'Withdrawn by applicant',
        },
      });

      return tx.application.findUniqueOrThrow({
        where: { id: applicationId },
        include: APPLICANT_APPLICATION_INCLUDE,
      });
    });

    return toApplicantAppDto(updated);
  }

  async listCompanyJobApplications(
    companyId: string,
    jobId: string,
    query: RecruiterApplicationsQueryDto,
  ): Promise<RecruiterApplicationListDataDto> {
    const job = await this.prismaService.db.job.findUnique({
      where: { id: jobId },
      select: { id: true, companyId: true },
    });

    if (!job) {
      throw new NotFoundException({
        code: 'JOB_NOT_FOUND',
        message: 'Job posting not found.',
      });
    }

    if (job.companyId !== companyId) {
      throw new ForbiddenException({
        code: 'JOB_FORBIDDEN',
        message: 'You can only view applications for jobs posted by your own company.',
      });
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.ApplicationWhereInput = {
      jobId,
      ...(query.stage ? { recruiterStage: query.stage } : {}),
    };

    const [items, total] = await Promise.all([
      this.prismaService.db.application.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip,
        take: limit,
        include: RECRUITER_APPLICATION_INCLUDE,
      }),
      this.prismaService.db.application.count({ where }),
    ]);

    return {
      items: items.map(toRecruiterAppDto),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getCompanyApplicationDetail(
    companyId: string,
    actorUserId: string,
    applicationId: string,
  ): Promise<RecruiterApplicationItemDto> {
    const existing = await this.prismaService.db.application.findUnique({
      where: { id: applicationId },
      include: RECRUITER_APPLICATION_INCLUDE,
    });

    if (!existing) {
      throw new NotFoundException({
        code: 'APPLICATION_NOT_FOUND',
        message: 'Application not found.',
      });
    }

    if (existing.job.companyId !== companyId) {
      throw new ForbiddenException({
        code: 'APPLICATION_FORBIDDEN',
        message: 'You can only view applications belonging to your own company.',
      });
    }

    if (
      existing.recruiterStage === RecruiterApplicationStage.NEW &&
      existing.applicantStatus !== ApplicantApplicationStatus.WITHDRAWN
    ) {
      const viewed = await this.prismaService.db.$transaction(async (tx) => {
        await tx.application.update({
          where: { id: applicationId },
          data: {
            recruiterStage: RecruiterApplicationStage.VIEWED,
            applicantStatus: ApplicantApplicationStatus.VIEWED,
            viewedAt: existing.viewedAt ?? new Date(),
          },
        });

        await tx.applicationStatusHistory.create({
          data: {
            applicationId,
            recruiterStage: RecruiterApplicationStage.VIEWED,
            applicantStatus: ApplicantApplicationStatus.VIEWED,
            changedByUserId: actorUserId,
            note: 'Opened by recruiter',
          },
        });

        return tx.application.findUniqueOrThrow({
          where: { id: applicationId },
          include: RECRUITER_APPLICATION_INCLUDE,
        });
      });

      return toRecruiterAppDto(viewed);
    }

    return toRecruiterAppDto(existing);
  }

  async updateCompanyApplicationStage(
    companyId: string,
    actorUserId: string,
    applicationId: string,
    dto: UpdateApplicationStageDto,
  ): Promise<RecruiterApplicationItemDto> {
    const existing = await this.prismaService.db.application.findUnique({
      where: { id: applicationId },
      include: RECRUITER_APPLICATION_INCLUDE,
    });

    if (!existing) {
      throw new NotFoundException({
        code: 'APPLICATION_NOT_FOUND',
        message: 'Application not found.',
      });
    }

    if (existing.job.companyId !== companyId) {
      throw new ForbiddenException({
        code: 'APPLICATION_FORBIDDEN',
        message: 'You can only update applications belonging to your own company.',
      });
    }

    if (existing.applicantStatus === ApplicantApplicationStatus.WITHDRAWN) {
      throw new BadRequestException({
        code: 'APPLICATION_WITHDRAWN',
        message: 'Withdrawn applications cannot be moved in the pipeline.',
      });
    }

    const mappedApplicantStatus = mapRecruiterStageToApplicantStatus(
      dto.stage,
    ) as ApplicantApplicationStatus;
    const nextNotes = dto.notes !== undefined ? dto.notes?.trim() || null : existing.recruiterNotes;
    const nextTags = dto.tags !== undefined ? normalizeStringList(dto.tags, 40) : existing.tags;

    const updated = await this.prismaService.db.$transaction(async (tx) => {
      await tx.application.update({
        where: { id: applicationId },
        data: {
          recruiterStage: dto.stage,
          applicantStatus: mappedApplicantStatus,
          viewedAt: existing.viewedAt ?? new Date(),
          recruiterNotes: nextNotes,
          tags: nextTags,
        },
      });

      await tx.applicationStatusHistory.create({
        data: {
          applicationId,
          recruiterStage: dto.stage,
          applicantStatus: mappedApplicantStatus,
          changedByUserId: actorUserId,
          note: dto.historyNote?.trim() || `Stage set to ${dto.stage}`,
        },
      });

      return tx.application.findUniqueOrThrow({
        where: { id: applicationId },
        include: RECRUITER_APPLICATION_INCLUDE,
      });
    });

    return toRecruiterAppDto(updated);
  }
}
