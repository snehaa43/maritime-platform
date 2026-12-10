import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { UserStatus } from '@maritime/db';
import { PrismaService } from '../../prisma/prisma.service';
import { IS_ADMIN_ROUTE_KEY } from '../decorators/admin-route.decorator';
import { type AuthenticatedRequest } from '../decorators/current-user.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import {
  ADMIN_IDLE_TIMEOUT_MS,
  CSRF_COOKIE_NAME,
  PUBLIC_ACCESS_COOKIE_NAME,
  TokenService,
} from '../tokens/token.service';
import { extractClientIp, isIpInAllowList } from '../utils/request-context';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly allowedOrigins: Set<string>;
  private readonly adminAllowedIps: string | undefined;

  constructor(
    private readonly reflector: Reflector,
    private readonly tokenService: TokenService,
    private readonly prismaService: PrismaService,
    configService: ConfigService,
  ) {
    const origins = configService
      .getOrThrow<string>('CORS_ORIGINS')
      .split(',')
      .map((o) => o.trim())
      .filter((o) => o.length > 0);
    this.allowedOrigins = new Set(origins);
    this.adminAllowedIps = configService.get<string>('ADMIN_ALLOWED_IPS');
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isAdminRoute =
      this.reflector.getAllAndOverride<boolean>(IS_ADMIN_ROUTE_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? false;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (isAdminRoute) {
      const clientIp = extractClientIp(request);
      if (!isIpInAllowList(clientIp, this.adminAllowedIps)) {
        throw new ForbiddenException({
          code: 'ADMIN_IP_NOT_ALLOWED',
          message: 'Access denied from this IP address.',
        });
      }
    }

    const isPublic =
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? false;

    if (isPublic) {
      return true;
    }

    const cookies = (request.cookies ?? {}) as Record<string, string | undefined>;
    const authHeader = request.header('authorization');
    const bearerToken =
      authHeader && authHeader.toLowerCase().startsWith('bearer ')
        ? authHeader.slice(7).trim()
        : undefined;

    const cookieName = isAdminRoute ? this.tokenService.adminCookieName : PUBLIC_ACCESS_COOKIE_NAME;
    const cookieToken = cookies[cookieName];

    // Admin cookies are never accepted on public routes, and public cookies are never accepted on admin routes.
    const rawToken = bearerToken || cookieToken;
    const usedCookieAuth = !bearerToken && Boolean(cookieToken);

    if (!rawToken) {
      throw new UnauthorizedException({
        code: 'AUTHENTICATION_REQUIRED',
        message: 'Authentication is required.',
      });
    }

    if (usedCookieAuth && MUTATING_METHODS.has(request.method.toUpperCase())) {
      this.verifyCsrfAndOrigin(request, cookies);
    }

    const expectedAudience = isAdminRoute ? 'admin' : 'public';
    const claims = this.tokenService.verifyAccessToken(rawToken, expectedAudience);

    const session = await this.prismaService.db.session.findUnique({
      where: { id: claims.sid },
      include: {
        user: {
          include: {
            roleRef: true,
          },
        },
      },
    });

    const now = new Date();

    if (
      !session ||
      session.userId !== claims.sub ||
      session.revokedAt !== null ||
      session.expiresAt <= now
    ) {
      throw new UnauthorizedException({
        code: 'SESSION_INVALID',
        message: 'Session is invalid or revoked.',
      });
    }

    if (session.isAdminSession !== isAdminRoute) {
      throw new UnauthorizedException({
        code: 'SESSION_SURFACE_MISMATCH',
        message: 'Session is not valid for this surface.',
      });
    }

    if (session.user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Your account has been suspended.',
      });
    }

    if (isAdminRoute) {
      if (!session.user.roleRef.isAdminRole || !session.user.totpEnabledAt) {
        throw new ForbiddenException({
          code: 'ADMIN_MFA_REQUIRED',
          message: 'Admin role with active TOTP MFA is required.',
        });
      }

      if (now.getTime() - session.lastActivityAt.getTime() > ADMIN_IDLE_TIMEOUT_MS) {
        await this.prismaService.db.session.update({
          where: { id: session.id },
          data: {
            revokedAt: now,
            revokedReason: 'ADMIN_IDLE_TIMEOUT',
          },
        });
        throw new UnauthorizedException({
          code: 'ADMIN_SESSION_IDLE_TIMEOUT',
          message: 'Admin session expired due to inactivity.',
        });
      }

      await this.prismaService.db.session.update({
        where: { id: session.id },
        data: { lastActivityAt: now },
      });
    }

    request.user = {
      userId: session.userId,
      sessionId: session.id,
      role: session.user.role,
      isAdminSession: session.isAdminSession,
    };

    return true;
  }

  private verifyCsrfAndOrigin(
    request: AuthenticatedRequest,
    cookies: Record<string, string | undefined>,
  ): void {
    const origin = request.header('origin');
    if (origin && !this.allowedOrigins.has(origin)) {
      throw new ForbiddenException({
        code: 'CSRF_ORIGIN_MISMATCH',
        message: 'Request origin is not permitted.',
      });
    }

    const csrfCookie = cookies[CSRF_COOKIE_NAME];
    const csrfHeader = request.header('x-csrf-token');

    if (
      !csrfCookie ||
      !csrfHeader ||
      csrfCookie !== csrfHeader ||
      !this.tokenService.verifyCsrfToken(csrfCookie)
    ) {
      throw new ForbiddenException({
        code: 'CSRF_TOKEN_INVALID',
        message: 'Missing or invalid CSRF token.',
      });
    }
  }
}
