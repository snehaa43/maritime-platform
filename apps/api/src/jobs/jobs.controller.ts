import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaginationQueryDto } from '@maritime/validation';
import {
  type AuthenticatedPrincipal,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import {
  type CompanyAuthenticatedRequest,
  VerifiedCompanyGuard,
} from '../companies/guards/verified-company.guard';
import {
  ApiChangeJobStatusDto,
  ApiCreateJobDto,
  ApiJobSearchQueryDto,
  ApiUpdateJobDto,
  JobDetailEnvelopeDto,
  type JobItemDto,
  type JobListDataDto,
  JobListEnvelopeDto,
} from './dto/job-swagger.dto';
import { JobsService } from './jobs.service';

@ApiTags('Jobs')
@Controller('jobs')
export class PublicJobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary:
      'Search open jobs from verified companies with rank, vessel type, INR salary, join date, duration, and location filters',
  })
  @ApiOkResponse({ type: JobListEnvelopeDto })
  async searchJobs(@Query() query: ApiJobSearchQueryDto): Promise<JobListDataDto> {
    return this.jobsService.searchPublicJobs(query);
  }

  @Public()
  @Get(':jobId')
  @ApiOperation({ summary: 'Get open verified job posting detail' })
  @ApiOkResponse({ type: JobDetailEnvelopeDto })
  async getJobDetail(@Param('jobId') jobId: string): Promise<JobItemDto> {
    return this.jobsService.getPublicJobDetail(jobId);
  }
}

@ApiTags('Recruiter Jobs')
@ApiBearerAuth()
@UseGuards(VerifiedCompanyGuard)
@Controller('recruiter/jobs')
export class RecruiterJobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Post a new maritime job (verified company recruiters only)' })
  @ApiOkResponse({ type: JobDetailEnvelopeDto })
  async createJob(
    @Req() req: CompanyAuthenticatedRequest,
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: ApiCreateJobDto,
  ): Promise<JobItemDto> {
    return this.jobsService.createJob(req.companyContext!.companyId, user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List jobs posted by the authenticated recruiter company' })
  @ApiOkResponse({ type: JobListEnvelopeDto })
  async listCompanyJobs(
    @Req() req: CompanyAuthenticatedRequest,
    @Query() query: PaginationQueryDto,
  ): Promise<JobListDataDto> {
    return this.jobsService.listRecruiterJobs(req.companyContext!.companyId, query);
  }

  @Get(':jobId')
  @ApiOperation({ summary: 'Get a job posted by the authenticated recruiter company' })
  @ApiOkResponse({ type: JobDetailEnvelopeDto })
  async getCompanyJob(
    @Req() req: CompanyAuthenticatedRequest,
    @Param('jobId') jobId: string,
  ): Promise<JobItemDto> {
    return this.jobsService.getRecruiterJob(req.companyContext!.companyId, jobId);
  }

  @Patch(':jobId')
  @ApiOperation({ summary: 'Update a job posted by the authenticated recruiter company' })
  @ApiOkResponse({ type: JobDetailEnvelopeDto })
  async updateCompanyJob(
    @Req() req: CompanyAuthenticatedRequest,
    @Param('jobId') jobId: string,
    @Body() dto: ApiUpdateJobDto,
  ): Promise<JobItemDto> {
    return this.jobsService.updateRecruiterJob(req.companyContext!.companyId, jobId, dto);
  }

  @Patch(':jobId/status')
  @ApiOperation({ summary: 'Pause, close, or reopen an owned company job posting' })
  @ApiOkResponse({ type: JobDetailEnvelopeDto })
  async changeCompanyJobStatus(
    @Req() req: CompanyAuthenticatedRequest,
    @Param('jobId') jobId: string,
    @Body() dto: ApiChangeJobStatusDto,
  ): Promise<JobItemDto> {
    return this.jobsService.changeRecruiterJobStatus(req.companyContext!.companyId, jobId, dto);
  }
}
