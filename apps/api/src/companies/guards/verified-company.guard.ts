import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { type CompanyMemberRole, CompanyVerificationStatus, UserRole } from '@maritime/db';
import { type AuthenticatedRequest } from '../../auth/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';

export interface VerifiedCompanyContext {
  companyId: string;
  legalName: string;
  memberRole: CompanyMemberRole;
  verificationStatus: CompanyVerificationStatus;
}

export interface CompanyAuthenticatedRequest extends AuthenticatedRequest {
  companyContext?: VerifiedCompanyContext;
}

/**
 * Reusable Phase 4 guard enforced on recruiter endpoints requiring a verified company
 * (e.g., Phase 5 job posting/pipeline and Phase 6 candidate search).
 */
@Injectable()
export class VerifiedCompanyGuard implements CanActivate {
  constructor(private readonly prismaService: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<CompanyAuthenticatedRequest>();
    const principal = request.user;

    if (
      !principal ||
      (principal.role !== UserRole.RECRUITER && principal.role !== UserRole.COMPANY_ADMIN)
    ) {
      throw new ForbiddenException({
        code: 'RECRUITER_ROLE_REQUIRED',
        message: 'A recruiter or company admin account is required.',
      });
    }

    const membership = await this.prismaService.db.companyMember.findUnique({
      where: { userId: principal.userId },
      include: {
        company: {
          select: {
            id: true,
            legalName: true,
            verificationStatus: true,
          },
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException({
        code: 'COMPANY_MEMBERSHIP_REQUIRED',
        message: 'You must onboard or join a company before accessing this resource.',
      });
    }

    if (membership.company.verificationStatus !== CompanyVerificationStatus.VERIFIED) {
      throw new ForbiddenException({
        code: 'COMPANY_NOT_VERIFIED',
        message: 'Your company must be verified by an administrator before performing this action.',
      });
    }

    request.companyContext = {
      companyId: membership.company.id,
      legalName: membership.company.legalName,
      memberRole: membership.memberRole,
      verificationStatus: membership.company.verificationStatus,
    };

    return true;
  }
}
