import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CompanyVerificationStatus, JobStatus, type Prisma } from '@maritime/db';
import {
  type ChangeJobStatusDto,
  type CreateJobDto,
  type JobSearchQueryDto,
  normalizeStringList,
  type PaginationQueryDto,
  type UpdateJobDto,
} from '@maritime/validation';
import { PrismaService } from '../prisma/prisma.service';
import type { JobItemDto, JobListDataDto } from './dto/job-swagger.dto';

function parseJoinDate(raw: string, field = 'joinDate'): Date {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException({
      code: 'INVALID_DATE',
      message: `${field} must be a valid ISO date.`,
    });
  }
  return parsed;
}

function validateSalaryRange(minPaise: number, maxPaise: number | null | undefined): void {
  if (maxPaise !== null && maxPaise !== undefined && maxPaise < minPaise) {
    throw new BadRequestException({
      code: 'SALARY_RANGE_INVALID',
      message: 'Maximum salary must be greater than or equal to minimum salary.',
    });
  }
}

const JOB_INCLUDE = {
  company: { select: { id: true, legalName: true } },
  rank: {
    select: {
      id: true,
      name: true,
      department: { select: { name: true } },
    },
  },
  vesselType: { select: { id: true, name: true } },
  _count: { select: { applications: true } },
} satisfies Prisma.JobInclude;

type JobWithRelations = Prisma.JobGetPayload<{ include: typeof JOB_INCLUDE }>;

function toJobItemDto(job: JobWithRelations): JobItemDto {
  return {
    id: job.id,
    companyId: job.companyId,
    companyName: job.company.legalName,
    title: job.title,
    rankId: job.rankId,
    rankName: job.rank.name,
    departmentName: job.rank.department.name,
    vesselTypeId: job.vesselTypeId,
    vesselTypeName: job.vesselType.name,
    location: job.location,
    salaryMinPaise: job.salaryMinPaise,
    salaryMaxPaise: job.salaryMaxPaise,
    salaryCurrency: job.salaryCurrency,
    salaryPeriod: job.salaryPeriod,
    joinDate: job.joinDate.toISOString().slice(0, 10),
    durationMonths: job.durationMonths,
    requiredDocuments: job.requiredDocuments,
    description: job.description,
    status: job.status,
    applicationsCount: job._count.applications,
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
  };
}

@Injectable()
export class JobsService {
  constructor(private readonly prismaService: PrismaService) {}

  private async verifyLookups(rankId?: string, vesselTypeId?: string): Promise<void> {
    if (rankId) {
      const rank = await this.prismaService.db.rank.findUnique({
        where: { id: rankId },
        select: { id: true, isActive: true },
      });
      if (!rank || !rank.isActive) {
        throw new BadRequestException({
          code: 'INVALID_RANK',
          message: 'Selected rank was not found or is inactive.',
        });
      }
    }

    if (vesselTypeId) {
      const vt = await this.prismaService.db.vesselType.findUnique({
        where: { id: vesselTypeId },
        select: { id: true, isActive: true },
      });
      if (!vt || !vt.isActive) {
        throw new BadRequestException({
          code: 'INVALID_VESSEL_TYPE',
          message: 'Selected vessel type was not found or is inactive.',
        });
      }
    }
  }

  private async getOwnedJobOrThrow(companyId: string, jobId: string): Promise<JobWithRelations> {
    const job = await this.prismaService.db.job.findUnique({
      where: { id: jobId },
      include: JOB_INCLUDE,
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
        message: 'You do not have permission to access another company job posting.',
      });
    }
    return job;
  }

  async createJob(companyId: string, userId: string, dto: CreateJobDto): Promise<JobItemDto> {
    validateSalaryRange(dto.salaryMinPaise, dto.salaryMaxPaise);
    await this.verifyLookups(dto.rankId, dto.vesselTypeId);
    const joinDate = parseJoinDate(dto.joinDate);
    const requiredDocuments = normalizeStringList(dto.requiredDocuments);

    const created = await this.prismaService.db.job.create({
      data: {
        companyId,
        createdByUserId: userId,
        title: dto.title.trim(),
        rankId: dto.rankId,
        vesselTypeId: dto.vesselTypeId,
        location: dto.location.trim(),
        salaryMinPaise: dto.salaryMinPaise,
        salaryMaxPaise: dto.salaryMaxPaise ?? null,
        salaryCurrency: 'INR',
        salaryPeriod: 'MONTHLY',
        joinDate,
        durationMonths: dto.durationMonths,
        requiredDocuments,
        description: dto.description?.trim() || null,
        status: JobStatus.OPEN,
      },
      include: JOB_INCLUDE,
    });

    return toJobItemDto(created);
  }

  async listRecruiterJobs(companyId: string, query: PaginationQueryDto): Promise<JobListDataDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.JobWhereInput = { companyId };

    const [items, total] = await Promise.all([
      this.prismaService.db.job.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        skip,
        take: limit,
        include: JOB_INCLUDE,
      }),
      this.prismaService.db.job.count({ where }),
    ]);

    return {
      items: items.map(toJobItemDto),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getRecruiterJob(companyId: string, jobId: string): Promise<JobItemDto> {
    const job = await this.getOwnedJobOrThrow(companyId, jobId);
    return toJobItemDto(job);
  }

  async updateRecruiterJob(
    companyId: string,
    jobId: string,
    dto: UpdateJobDto,
  ): Promise<JobItemDto> {
    const existing = await this.getOwnedJobOrThrow(companyId, jobId);
    const nextMin = dto.salaryMinPaise ?? existing.salaryMinPaise;
    const nextMax = dto.salaryMaxPaise !== undefined ? dto.salaryMaxPaise : existing.salaryMaxPaise;
    validateSalaryRange(nextMin, nextMax);
    await this.verifyLookups(dto.rankId, dto.vesselTypeId);

    const updated = await this.prismaService.db.job.update({
      where: { id: jobId },
      data: {
        title: dto.title !== undefined ? dto.title.trim() : existing.title,
        rankId: dto.rankId ?? existing.rankId,
        vesselTypeId: dto.vesselTypeId ?? existing.vesselTypeId,
        location: dto.location !== undefined ? dto.location.trim() : existing.location,
        salaryMinPaise: nextMin,
        salaryMaxPaise: nextMax,
        joinDate: dto.joinDate !== undefined ? parseJoinDate(dto.joinDate) : existing.joinDate,
        durationMonths: dto.durationMonths ?? existing.durationMonths,
        requiredDocuments:
          dto.requiredDocuments !== undefined
            ? normalizeStringList(dto.requiredDocuments)
            : existing.requiredDocuments,
        description:
          dto.description !== undefined ? dto.description?.trim() || null : existing.description,
      },
      include: JOB_INCLUDE,
    });

    return toJobItemDto(updated);
  }

  async changeRecruiterJobStatus(
    companyId: string,
    jobId: string,
    dto: ChangeJobStatusDto,
  ): Promise<JobItemDto> {
    await this.getOwnedJobOrThrow(companyId, jobId);

    const updated = await this.prismaService.db.job.update({
      where: { id: jobId },
      data: { status: dto.status },
      include: JOB_INCLUDE,
    });

    return toJobItemDto(updated);
  }

  async searchPublicJobs(query: JobSearchQueryDto): Promise<JobListDataDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const andConditions: Prisma.JobWhereInput[] = [
      { status: JobStatus.OPEN },
      { company: { verificationStatus: CompanyVerificationStatus.VERIFIED } },
    ];

    if (query.departmentId) andConditions.push({ rank: { departmentId: query.departmentId } });
    if (query.rankId) andConditions.push({ rankId: query.rankId });
    if (query.vesselTypeId) andConditions.push({ vesselTypeId: query.vesselTypeId });
    if (query.vesselTypeIds) {
      const vesselTypeIdList = normalizeStringList(query.vesselTypeIds.split(','), 100);
      if (vesselTypeIdList.length > 0) {
        andConditions.push({ vesselTypeId: { in: vesselTypeIdList } });
      }
    }

    if (query.minSalaryPaise !== undefined) {
      andConditions.push({
        OR: [
          { salaryMaxPaise: { gte: query.minSalaryPaise } },
          { salaryMaxPaise: null, salaryMinPaise: { gte: query.minSalaryPaise } },
        ],
      });
    }

    if (query.maxSalaryPaise !== undefined) {
      andConditions.push({ salaryMinPaise: { lte: query.maxSalaryPaise } });
    }

    if (query.joinFrom) {
      andConditions.push({ joinDate: { gte: parseJoinDate(query.joinFrom, 'joinFrom') } });
    }
    if (query.joinTo) {
      andConditions.push({ joinDate: { lte: parseJoinDate(query.joinTo, 'joinTo') } });
    }
    if (query.maxDurationMonths !== undefined) {
      andConditions.push({ durationMonths: { lte: query.maxDurationMonths } });
    }

    const locationTerm = query.location?.trim();
    if (locationTerm) {
      andConditions.push({ location: { contains: locationTerm, mode: 'insensitive' } });
    }

    const searchTerm = query.search?.trim();
    if (searchTerm) {
      andConditions.push({
        OR: [
          { title: { contains: searchTerm, mode: 'insensitive' } },
          { location: { contains: searchTerm, mode: 'insensitive' } },
          { company: { legalName: { contains: searchTerm, mode: 'insensitive' } } },
        ],
      });
    }

    const where: Prisma.JobWhereInput = { AND: andConditions };

    const [items, total] = await Promise.all([
      this.prismaService.db.job.findMany({
        where,
        orderBy: [{ joinDate: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
        include: JOB_INCLUDE,
      }),
      this.prismaService.db.job.count({ where }),
    ]);

    return {
      items: items.map(toJobItemDto),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getPublicJobDetail(jobId: string): Promise<JobItemDto> {
    const job = await this.prismaService.db.job.findFirst({
      where: {
        id: jobId,
        status: JobStatus.OPEN,
        company: { verificationStatus: CompanyVerificationStatus.VERIFIED },
      },
      include: JOB_INCLUDE,
    });

    if (!job) {
      throw new NotFoundException({
        code: 'JOB_NOT_FOUND',
        message: 'Open verified job posting not found.',
      });
    }

    return toJobItemDto(job);
  }
}
