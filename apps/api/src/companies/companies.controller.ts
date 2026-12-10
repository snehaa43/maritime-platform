import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@maritime/db';
import {
  type AuthenticatedPrincipal,
  type AuthenticatedRequest,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { extractClientIp, extractDeviceId } from '../auth/utils/request-context';
import { CompaniesService } from './companies.service';
import {
  ApiAcceptRecruiterInviteDto,
  ApiCreateCompanyDto,
  ApiInviteRecruiterDto,
  ApiUploadCompanyDocDto,
  CompanyDocumentEnvelopeDto,
  MyCompanyEnvelopeDto,
  RecruiterInviteCreatedEnvelopeDto,
  VerifiedCompanyProbeEnvelopeDto,
} from './dto/company-swagger.dto';
import {
  type CompanyAuthenticatedRequest,
  VerifiedCompanyGuard,
} from './guards/verified-company.guard';

@ApiTags('Companies')
@ApiBearerAuth()
@Controller({ path: 'companies', version: '1' })
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  private getRequestContext(req: AuthenticatedRequest) {
    return {
      ipAddress: extractClientIp(req),
      deviceId: extractDeviceId(req),
      userAgent: req.header('user-agent') ?? null,
      requestId: req.requestId ?? null,
    };
  }

  @Post()
  @Roles(UserRole.RECRUITER, UserRole.COMPANY_ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary:
      'Onboard a new company (creates PENDING verification record and promotes creator to COMPANY_ADMIN)',
  })
  @ApiOkResponse({ type: MyCompanyEnvelopeDto })
  createCompany(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: ApiCreateCompanyDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.companiesService.createCompany(user.userId, dto, this.getRequestContext(req));
  }

  @Get('me')
  @Roles(UserRole.RECRUITER, UserRole.COMPANY_ADMIN)
  @ApiOperation({ summary: 'Get caller company profile, verification status, docs, and members' })
  @ApiOkResponse({ type: MyCompanyEnvelopeDto })
  getMyCompany(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.companiesService.getMyCompany(user.userId);
  }

  @Post('me/documents')
  @Roles(UserRole.RECRUITER, UserRole.COMPANY_ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Upload private registration proof document (PDF, JPEG, or PNG up to 10 MB)',
  })
  @ApiOkResponse({ type: CompanyDocumentEnvelopeDto })
  uploadDocument(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: ApiUploadCompanyDocDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.companiesService.uploadRegistrationDoc(
      user.userId,
      dto,
      this.getRequestContext(req),
    );
  }

  @Post('me/resubmit')
  @Roles(UserRole.RECRUITER, UserRole.COMPANY_ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resubmit a rejected company back to PENDING verification queue' })
  @ApiOkResponse({ type: MyCompanyEnvelopeDto })
  resubmit(@CurrentUser() user: AuthenticatedPrincipal, @Req() req: AuthenticatedRequest) {
    return this.companiesService.resubmitForVerification(user.userId, this.getRequestContext(req));
  }

  @Post('me/invites')
  @Roles(UserRole.COMPANY_ADMIN, UserRole.RECRUITER)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Invite a recruiter or company admin by email' })
  @ApiOkResponse({ type: RecruiterInviteCreatedEnvelopeDto })
  inviteRecruiter(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: ApiInviteRecruiterDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.companiesService.inviteRecruiter(user.userId, dto, this.getRequestContext(req));
  }

  @Post('invites/accept')
  @Roles(UserRole.RECRUITER, UserRole.COMPANY_ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Accept a recruiter email invitation token' })
  @ApiOkResponse({ type: MyCompanyEnvelopeDto })
  acceptInvite(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: ApiAcceptRecruiterInviteDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.companiesService.acceptInvite(user.userId, dto, this.getRequestContext(req));
  }

  @Get('me/verified-status')
  @Roles(UserRole.RECRUITER, UserRole.COMPANY_ADMIN)
  @UseGuards(VerifiedCompanyGuard)
  @ApiOperation({
    summary: 'Verified-company guard check endpoint (blocks unverified companies)',
  })
  @ApiOkResponse({ type: VerifiedCompanyProbeEnvelopeDto })
  getVerifiedStatus(@Req() req: CompanyAuthenticatedRequest) {
    return {
      verified: true,
      companyId: req.companyContext!.companyId,
      legalName: req.companyContext!.legalName,
      memberRole: req.companyContext!.memberRole,
    };
  }

  @Public()
  @Get('public')
  @ApiOperation({ summary: 'List verified companies employing candidates on the platform' })
  listPublicCompanies() {
    return this.companiesService.listPublicCompanies();
  }
}
