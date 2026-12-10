import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@maritime/db';
import { AdminRoute } from '../auth/decorators/admin-route.decorator';
import {
  type AuthenticatedPrincipal,
  type AuthenticatedRequest,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { extractClientIp, extractDeviceId } from '../auth/utils/request-context';
import { AdminService } from './admin.service';
import {
  AdminAuditLogListDataDto,
  AdminAuditLogListEnvelopeDto,
  AdminCompanyDetailEnvelopeDto,
  AdminCompanyListEnvelopeDto,
  AdminUserDetailEnvelopeDto,
  AdminUserListEnvelopeDto,
  ApiAdminAuditLogQueryDto,
  ApiAdminCompanyQueryDto,
  ApiAdminUserQueryDto,
} from './dto/admin-portal-swagger.dto';

@ApiTags('Admin Portal')
@ApiBearerAuth()
@AdminRoute()
@Controller({ path: 'admin', version: '1' })
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  private getRequestContext(req: AuthenticatedRequest) {
    return {
      ipAddress: extractClientIp(req),
      deviceId: extractDeviceId(req),
      userAgent: req.header('user-agent') ?? null,
      requestId: req.requestId ?? null,
    };
  }

  @Get('audit-logs')
  @Roles(UserRole.SUPER_ADMIN, UserRole.SUPPORT_AGENT)
  @RequirePermissions({ action: 'read', resource: 'admin:audit' })
  @ApiOperation({ summary: 'Search and paginate immutable audit logs' })
  @ApiOkResponse({ type: AdminAuditLogListEnvelopeDto })
  listAuditLogs(
    @CurrentUser() actor: AuthenticatedPrincipal,
    @Query() query: ApiAdminAuditLogQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<AdminAuditLogListDataDto> {
    return this.adminService.listAuditLogs(actor, query, this.getRequestContext(req));
  }

  @Get('users')
  @Roles(UserRole.SUPER_ADMIN, UserRole.SUPPORT_AGENT, UserRole.VERIFICATION_OFFICER)
  @RequirePermissions({ action: 'read', resource: 'admin:dashboard' })
  @ApiOperation({ summary: 'Search, filter, and paginate users' })
  @ApiOkResponse({ type: AdminUserListEnvelopeDto })
  listUsers(
    @CurrentUser() actor: AuthenticatedPrincipal,
    @Query() query: ApiAdminUserQueryDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.adminService.listUsers(actor, query, this.getRequestContext(req));
  }

  @Get('users/:userId')
  @Roles(UserRole.SUPER_ADMIN, UserRole.SUPPORT_AGENT, UserRole.VERIFICATION_OFFICER)
  @RequirePermissions({ action: 'read', resource: 'admin:dashboard' })
  @ApiOperation({ summary: 'View user detail and linked applicant profile summary' })
  @ApiOkResponse({ type: AdminUserDetailEnvelopeDto })
  getUserDetail(
    @CurrentUser() actor: AuthenticatedPrincipal,
    @Param('userId') userId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.adminService.getUserDetail(actor, userId, this.getRequestContext(req));
  }

  @Get('companies')
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.VERIFICATION_OFFICER,
    UserRole.SUPPORT_AGENT,
    UserRole.FINANCE,
  )
  @RequirePermissions({ action: 'read', resource: 'admin:dashboard' })
  @ApiOperation({ summary: 'Search, filter, and paginate registered companies' })
  @ApiOkResponse({ type: AdminCompanyListEnvelopeDto })
  listCompanies(
    @CurrentUser() actor: AuthenticatedPrincipal,
    @Query() query: ApiAdminCompanyQueryDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.adminService.listCompanies(actor, query, this.getRequestContext(req));
  }

  @Get('companies/:companyId')
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.VERIFICATION_OFFICER,
    UserRole.SUPPORT_AGENT,
    UserRole.FINANCE,
  )
  @RequirePermissions({ action: 'read', resource: 'admin:dashboard' })
  @ApiOperation({ summary: 'View company details' })
  @ApiOkResponse({ type: AdminCompanyDetailEnvelopeDto })
  getCompanyDetail(
    @CurrentUser() actor: AuthenticatedPrincipal,
    @Param('companyId') companyId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.adminService.getCompanyDetail(actor, companyId, this.getRequestContext(req));
  }
}
