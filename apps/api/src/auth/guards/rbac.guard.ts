import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type UserRole } from '@maritime/db';
import { PrismaService } from '../../prisma/prisma.service';
import { type AuthenticatedRequest } from '../decorators/current-user.decorator';
import { PERMISSIONS_KEY, type RequiredPermission } from '../decorators/permissions.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prismaService: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic =
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? false;
    if (isPublic) {
      return true;
    }

    const requiredRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const requiredPermissions = this.reflector.getAllAndOverride<RequiredPermission[] | undefined>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles?.length && !requiredPermissions?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const principal = request.user;
    if (!principal) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Insufficient role or permissions.',
      });
    }

    if (requiredRoles && requiredRoles.length > 0 && !requiredRoles.includes(principal.role)) {
      throw new ForbiddenException({
        code: 'ROLE_FORBIDDEN',
        message: 'Your account role cannot access this resource.',
      });
    }

    if (requiredPermissions && requiredPermissions.length > 0) {
      const roleWithPermissions = await this.prismaService.db.role.findUnique({
        where: { name: principal.role },
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      });

      const grantedSet = new Set(
        (roleWithPermissions?.permissions ?? []).map(
          (rp) => `${rp.permission.action}:${rp.permission.resource}`,
        ),
      );

      for (const reqPerm of requiredPermissions) {
        if (!grantedSet.has(`${reqPerm.action}:${reqPerm.resource}`)) {
          throw new ForbiddenException({
            code: 'PERMISSION_DENIED',
            message: `Missing required permission (${reqPerm.action}:${reqPerm.resource}).`,
          });
        }
      }
    }

    return true;
  }
}
