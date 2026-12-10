import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type CreateSeaServiceDto,
  type UpdateSeaServiceDto,
  type UpsertApplicantProfileDto,
} from '@maritime/validation';
import { PrismaService } from '../prisma/prisma.service';
import { ProfilePdfService, type ProfileSummaryView } from './profile-pdf.service';

function toDateOnlyIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

function parseDateInput(raw: string, fieldName: string): Date {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException({
      code: 'INVALID_DATE',
      message: `${fieldName} is not a valid ISO date.`,
    });
  }
  return parsed;
}

@Injectable()
export class ProfilesService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly profilePdfService: ProfilePdfService,
  ) {}

  private async validateProfileLookups(dto: UpsertApplicantProfileDto): Promise<string[]> {
    if (!dto.isStudent) {
      if (!dto.departmentId || !dto.rankId) {
        throw new BadRequestException({
          code: 'RANK_DEPARTMENT_REQUIRED',
          message: 'Department and rank are required for seafarer profiles.',
        });
      }
    } else if (!dto.instituteName || !dto.courseName || !dto.expectedGraduationDate) {
      throw new BadRequestException({
        code: 'STUDENT_FIELDS_REQUIRED',
        message: 'Institute, course, and expected graduation date are required in student mode.',
      });
    }

    if (dto.departmentId) {
      const dept = await this.prismaService.db.department.findUnique({
        where: { id: dto.departmentId },
        select: { id: true, isActive: true },
      });
      if (!dept || !dept.isActive) {
        throw new BadRequestException({
          code: 'INVALID_DEPARTMENT',
          message: 'Selected department was not found or is inactive.',
        });
      }
    }

    if (dto.rankId) {
      const rank = await this.prismaService.db.rank.findUnique({
        where: { id: dto.rankId },
        select: { id: true, departmentId: true, isActive: true },
      });
      if (!rank || !rank.isActive) {
        throw new BadRequestException({
          code: 'INVALID_RANK',
          message: 'Selected rank was not found or is inactive.',
        });
      }
      if (dto.departmentId && rank.departmentId !== dto.departmentId) {
        throw new BadRequestException({
          code: 'RANK_DEPARTMENT_MISMATCH',
          message: 'Selected rank does not belong to the chosen department.',
        });
      }
    }

    const uniqueVesselTypeIds = [...new Set(dto.vesselTypeIds ?? [])];
    if (uniqueVesselTypeIds.length > 0) {
      const activeCount = await this.prismaService.db.vesselType.count({
        where: { id: { in: uniqueVesselTypeIds }, isActive: true },
      });
      if (activeCount !== uniqueVesselTypeIds.length) {
        throw new BadRequestException({
          code: 'INVALID_VESSEL_TYPE',
          message: 'One or more selected vessel types were not found or are inactive.',
        });
      }
    }

    return uniqueVesselTypeIds;
  }

  private async validateSeaServiceLookupsAndDates(input: {
    vesselTypeId?: string;
    rankId?: string;
    fromDate: Date;
    toDate: Date | null;
  }): Promise<void> {
    if (input.toDate && input.toDate < input.fromDate) {
      throw new BadRequestException({
        code: 'INVALID_DATE_RANGE',
        message: 'End date (toDate) cannot be earlier than start date (fromDate).',
      });
    }

    if (input.vesselTypeId) {
      const vt = await this.prismaService.db.vesselType.findUnique({
        where: { id: input.vesselTypeId },
        select: { id: true, isActive: true },
      });
      if (!vt || !vt.isActive) {
        throw new BadRequestException({
          code: 'INVALID_VESSEL_TYPE',
          message: 'Selected vessel type was not found or is inactive.',
        });
      }
    }

    if (input.rankId) {
      const rank = await this.prismaService.db.rank.findUnique({
        where: { id: input.rankId },
        select: { id: true, isActive: true },
      });
      if (!rank || !rank.isActive) {
        throw new BadRequestException({
          code: 'INVALID_RANK',
          message: 'Selected rank was not found or is inactive.',
        });
      }
    }
  }

  async getMyProfile(userId: string) {
    const user = await this.prismaService.db.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        phone: true,
        applicantProfile: {
          include: {
            department: { select: { id: true, name: true } },
            rank: { select: { id: true, name: true } },
            vesselTypes: {
              include: {
                vesselType: { select: { id: true, code: true, name: true, category: true } },
              },
            },
            seaServices: {
              orderBy: [{ fromDate: 'desc' }, { createdAt: 'desc' }],
              include: {
                vesselType: { select: { id: true, name: true } },
                rank: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'User not found.' });
    }

    const p = user.applicantProfile;
    if (!p) {
      return {
        profile: null,
        accountContact: { email: user.email, phone: user.phone },
      };
    }

    return {
      profile: {
        id: p.id,
        userId: p.userId,
        isStudent: p.isStudent,
        fullName: p.fullName,
        dateOfBirth: toDateOnlyIso(p.dateOfBirth),
        nationality: p.nationality,
        languages: p.languages,
        city: p.city,
        stateOrRegion: p.stateOrRegion,
        country: p.country,
        contactEmail: p.contactEmail,
        contactPhone: p.contactPhone,
        headline: p.headline,
        departmentId: p.departmentId,
        departmentName: p.department?.name ?? null,
        rankId: p.rankId,
        rankName: p.rank?.name ?? null,
        vesselTypes: p.vesselTypes.map((vt) => ({
          id: vt.vesselType.id,
          code: vt.vesselType.code,
          name: vt.vesselType.name,
          category: vt.vesselType.category,
        })),
        availabilityDate: toDateOnlyIso(p.availabilityDate),
        expectedSalaryPaise: p.expectedSalaryPaise,
        expectedSalaryCurrency: p.expectedSalaryCurrency,
        expectedSalaryPeriod: p.expectedSalaryPeriod,
        yearsOfExperience: p.yearsOfExperience,
        instituteName: p.instituteName,
        courseName: p.courseName,
        expectedGraduationDate: toDateOnlyIso(p.expectedGraduationDate),
        seaServices: p.seaServices.map((ss) => ({
          id: ss.id,
          vesselName: ss.vesselName,
          vesselTypeId: ss.vesselTypeId,
          vesselTypeName: ss.vesselType.name,
          rankId: ss.rankId,
          rankName: ss.rank.name,
          companyName: ss.companyName,
          fromDate: toDateOnlyIso(ss.fromDate) ?? '',
          toDate: toDateOnlyIso(ss.toDate),
        })),
      },
      accountContact: { email: user.email, phone: user.phone },
    };
  }

  async upsertMyProfile(userId: string, dto: UpsertApplicantProfileDto) {
    const vesselTypeIds = await this.validateProfileLookups(dto);

    const profileData = {
      isStudent: dto.isStudent,
      fullName: dto.fullName.trim(),
      dateOfBirth: dto.dateOfBirth ? parseDateInput(dto.dateOfBirth, 'dateOfBirth') : null,
      nationality: dto.nationality.trim(),
      languages: dto.languages.map((l) => l.trim()),
      city: dto.city?.trim() || null,
      stateOrRegion: dto.stateOrRegion?.trim() || null,
      country: dto.country?.trim() || null,
      contactEmail: dto.contactEmail?.trim() || null,
      contactPhone: dto.contactPhone?.trim() || null,
      headline: dto.headline?.trim() || null,
      departmentId: dto.departmentId ?? null,
      rankId: dto.rankId ?? null,
      availabilityDate: dto.availabilityDate
        ? parseDateInput(dto.availabilityDate, 'availabilityDate')
        : null,
      expectedSalaryPaise: dto.expectedSalaryPaise ?? null,
      expectedSalaryCurrency: 'INR',
      expectedSalaryPeriod: 'MONTHLY',
      yearsOfExperience: dto.yearsOfExperience ?? null,
      instituteName: dto.isStudent ? dto.instituteName?.trim() || null : null,
      courseName: dto.isStudent ? dto.courseName?.trim() || null : null,
      expectedGraduationDate:
        dto.isStudent && dto.expectedGraduationDate
          ? parseDateInput(dto.expectedGraduationDate, 'expectedGraduationDate')
          : null,
    };

    await this.prismaService.db.$transaction(async (tx) => {
      const saved = await tx.applicantProfile.upsert({
        where: { userId },
        update: profileData,
        create: {
          userId,
          ...profileData,
        },
        select: { id: true },
      });

      await tx.applicantProfileVesselType.deleteMany({ where: { profileId: saved.id } });
      if (vesselTypeIds.length > 0) {
        await tx.applicantProfileVesselType.createMany({
          data: vesselTypeIds.map((vesselTypeId) => ({
            profileId: saved.id,
            vesselTypeId,
          })),
        });
      }
    });

    return this.getMyProfile(userId);
  }

  async listMySeaServices(userId: string) {
    const profile = await this.prismaService.db.applicantProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      return [];
    }

    const entries = await this.prismaService.db.seaService.findMany({
      where: { profileId: profile.id },
      orderBy: [{ fromDate: 'desc' }, { createdAt: 'desc' }],
      include: {
        vesselType: { select: { id: true, name: true } },
        rank: { select: { id: true, name: true } },
      },
    });

    return entries.map((ss) => ({
      id: ss.id,
      vesselName: ss.vesselName,
      vesselTypeId: ss.vesselTypeId,
      vesselTypeName: ss.vesselType.name,
      rankId: ss.rankId,
      rankName: ss.rank.name,
      companyName: ss.companyName,
      fromDate: toDateOnlyIso(ss.fromDate) ?? '',
      toDate: toDateOnlyIso(ss.toDate),
    }));
  }

  async createMySeaService(userId: string, dto: CreateSeaServiceDto) {
    const profile = await this.prismaService.db.applicantProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      throw new BadRequestException({
        code: 'PROFILE_REQUIRED',
        message: 'Create your applicant profile before adding sea service records.',
      });
    }

    const fromDate = parseDateInput(dto.fromDate, 'fromDate');
    const toDate = dto.toDate ? parseDateInput(dto.toDate, 'toDate') : null;

    await this.validateSeaServiceLookupsAndDates({
      vesselTypeId: dto.vesselTypeId,
      rankId: dto.rankId,
      fromDate,
      toDate,
    });

    const created = await this.prismaService.db.seaService.create({
      data: {
        profileId: profile.id,
        vesselName: dto.vesselName.trim(),
        vesselTypeId: dto.vesselTypeId,
        rankId: dto.rankId,
        companyName: dto.companyName.trim(),
        fromDate,
        toDate,
      },
      include: {
        vesselType: { select: { id: true, name: true } },
        rank: { select: { id: true, name: true } },
      },
    });

    return {
      id: created.id,
      vesselName: created.vesselName,
      vesselTypeId: created.vesselTypeId,
      vesselTypeName: created.vesselType.name,
      rankId: created.rankId,
      rankName: created.rank.name,
      companyName: created.companyName,
      fromDate: toDateOnlyIso(created.fromDate) ?? '',
      toDate: toDateOnlyIso(created.toDate),
    };
  }

  async updateMySeaService(userId: string, seaServiceId: string, dto: UpdateSeaServiceDto) {
    const existing = await this.prismaService.db.seaService.findUnique({
      where: { id: seaServiceId },
      include: { profile: { select: { userId: true } } },
    });

    if (!existing) {
      throw new NotFoundException({
        code: 'SEA_SERVICE_NOT_FOUND',
        message: 'Sea service record not found.',
      });
    }
    if (existing.profile.userId !== userId) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'You do not have permission to modify this sea service record.',
      });
    }

    const nextFromDate = dto.fromDate
      ? parseDateInput(dto.fromDate, 'fromDate')
      : existing.fromDate;
    const nextToDate =
      dto.toDate === undefined
        ? existing.toDate
        : dto.toDate === null
          ? null
          : parseDateInput(dto.toDate, 'toDate');

    await this.validateSeaServiceLookupsAndDates({
      vesselTypeId: dto.vesselTypeId,
      rankId: dto.rankId,
      fromDate: nextFromDate,
      toDate: nextToDate,
    });

    const updated = await this.prismaService.db.seaService.update({
      where: { id: seaServiceId },
      data: {
        ...(dto.vesselName !== undefined ? { vesselName: dto.vesselName.trim() } : {}),
        ...(dto.vesselTypeId !== undefined ? { vesselTypeId: dto.vesselTypeId } : {}),
        ...(dto.rankId !== undefined ? { rankId: dto.rankId } : {}),
        ...(dto.companyName !== undefined ? { companyName: dto.companyName.trim() } : {}),
        fromDate: nextFromDate,
        toDate: nextToDate,
      },
      include: {
        vesselType: { select: { id: true, name: true } },
        rank: { select: { id: true, name: true } },
      },
    });

    return {
      id: updated.id,
      vesselName: updated.vesselName,
      vesselTypeId: updated.vesselTypeId,
      vesselTypeName: updated.vesselType.name,
      rankId: updated.rankId,
      rankName: updated.rank.name,
      companyName: updated.companyName,
      fromDate: toDateOnlyIso(updated.fromDate) ?? '',
      toDate: toDateOnlyIso(updated.toDate),
    };
  }

  async deleteMySeaService(userId: string, seaServiceId: string) {
    const existing = await this.prismaService.db.seaService.findUnique({
      where: { id: seaServiceId },
      include: { profile: { select: { userId: true } } },
    });

    if (!existing) {
      throw new NotFoundException({
        code: 'SEA_SERVICE_NOT_FOUND',
        message: 'Sea service record not found.',
      });
    }
    if (existing.profile.userId !== userId) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'You do not have permission to delete this sea service record.',
      });
    }

    await this.prismaService.db.seaService.delete({ where: { id: seaServiceId } });
    return { deleted: true, id: seaServiceId };
  }

  async getMyProfileSummary(userId: string): Promise<ProfileSummaryView> {
    const { profile, accountContact } = await this.getMyProfile(userId);
    if (!profile) {
      throw new NotFoundException({
        code: 'PROFILE_NOT_FOUND',
        message: 'Complete your applicant profile before viewing or exporting your summary.',
      });
    }

    const applications = this.prismaService.db.application
      ? await this.prismaService.db.application.findMany({
          where: { applicantUserId: userId },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          select: {
            id: true,
            applicantStatus: true,
            createdAt: true,
            job: {
              select: {
                title: true,
                company: { select: { legalName: true } },
              },
            },
          },
        })
      : [];

    const locationParts = [profile.city, profile.stateOrRegion, profile.country].filter(
      (part): part is string => Boolean(part && part.trim().length > 0),
    );

    return {
      generatedAt: new Date().toISOString(),
      whoTheyAre: {
        fullName: profile.fullName,
        isStudent: profile.isStudent,
        headline: profile.headline,
        nationality: profile.nationality,
        dateOfBirth: profile.dateOfBirth,
        location: locationParts.length > 0 ? locationParts.join(', ') : null,
        languages: profile.languages,
        contactEmail: profile.contactEmail ?? accountContact.email,
        contactPhone: profile.contactPhone ?? accountContact.phone,
      },
      whatTheyDo: {
        departmentName: profile.departmentName,
        rankName: profile.rankName,
        vesselTypes: profile.vesselTypes.map((vt) => vt.name),
        availabilityDate: profile.availabilityDate,
        expectedSalaryPaise: profile.expectedSalaryPaise,
        expectedSalaryCurrency: profile.expectedSalaryCurrency,
        expectedSalaryPeriod: profile.expectedSalaryPeriod,
        yearsOfExperience: profile.yearsOfExperience,
        instituteName: profile.instituteName,
        courseName: profile.courseName,
        expectedGraduationDate: profile.expectedGraduationDate,
      },
      seaServices: profile.seaServices.map((ss) => ({
        id: ss.id,
        vesselName: ss.vesselName,
        vesselTypeName: ss.vesselTypeName,
        rankName: ss.rankName,
        companyName: ss.companyName,
        fromDate: ss.fromDate,
        toDate: ss.toDate,
      })),
      whereTheyApplied: applications.map((app) => ({
        applicationId: app.id,
        jobTitle: app.job.title,
        companyName: app.job.company.legalName,
        status: app.applicantStatus,
        appliedAt: app.createdAt.toISOString(),
      })),
    };
  }

  async exportMyProfilePdf(userId: string): Promise<Buffer> {
    const summary = await this.getMyProfileSummary(userId);
    return this.profilePdfService.generateSummaryPdf(summary);
  }
}
