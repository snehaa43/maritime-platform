import { randomUUID } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { type UserRole, UserStatus } from '@maritime/db';
import { AuditService } from '../../audit/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CryptoService } from '../crypto/crypto.service';
import {
  ADMIN_IDLE_TIMEOUT_MS,
  ADMIN_REFRESH_TTL_SECONDS,
  PUBLIC_REFRESH_TTL_SECONDS,
  TokenService,
} from '../tokens/token.service';

export interface CreateSessionInput {
  userId: string;
  role: UserRole;
  isAdminSession: boolean;
  deviceId: string;
  deviceName?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

export interface IssuedSessionTokens {
  sessionId: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

@Injectable()
export class SessionService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly cryptoService: CryptoService,
    private readonly tokenService: TokenService,
    private readonly auditService: AuditService,
  ) {}

  async createSession(input: CreateSessionInput): Promise<IssuedSessionTokens> {
    const rawRefreshToken = this.cryptoService.generateRandomToken(48);
    const refreshTokenHash = this.cryptoService.sha256Hex(rawRefreshToken);
    const familyId = randomUUID();
    const ttlSeconds = input.isAdminSession
      ? ADMIN_REFRESH_TTL_SECONDS
      : PUBLIC_REFRESH_TTL_SECONDS;
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

    const session = await this.prismaService.db.session.create({
      data: {
        userId: input.userId,
        familyId,
        refreshTokenHash,
        deviceId: input.deviceId,
        deviceName: input.deviceName ?? null,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
        isAdminSession: input.isAdminSession,
        expiresAt,
      },
    });

    const accessToken = this.tokenService.signAccessToken({
      sub: input.userId,
      sid: session.id,
      role: input.role,
      aud: input.isAdminSession ? 'admin' : 'public',
    });

    return {
      sessionId: session.id,
      accessToken,
      refreshToken: rawRefreshToken,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async rotateRefreshToken(
    rawRefreshToken: string,
    expectedIsAdminSession: boolean,
    context: { ipAddress?: string | null; userAgent?: string | null; requestId?: string | null },
  ): Promise<IssuedSessionTokens & { userId: string; role: UserRole }> {
    const refreshTokenHash = this.cryptoService.sha256Hex(rawRefreshToken);
    const existing = await this.prismaService.db.session.findUnique({
      where: { refreshTokenHash },
      include: { user: true },
    });

    if (!existing) {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh token is invalid.',
      });
    }

    if (existing.isAdminSession !== expectedIsAdminSession) {
      throw new UnauthorizedException({
        code: 'SESSION_SURFACE_MISMATCH',
        message: 'Refresh token is not valid for this surface.',
      });
    }

    const now = new Date();

    // Reuse detection: if this token was already rotated or revoked, revoke the entire token family.
    if (existing.rotatedAt !== null || existing.revokedAt !== null) {
      await this.prismaService.db.session.updateMany({
        where: {
          familyId: existing.familyId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
          revokedReason: 'REFRESH_TOKEN_REUSE_DETECTED',
        },
      });

      await this.auditService.log({
        actorUserId: existing.userId,
        actorRole: existing.user.role,
        action: 'SESSION_REFRESH_REUSE_DETECTED',
        resource: 'sessions',
        targetId: existing.familyId,
        afterData: {
          compromisedSessionId: existing.id,
          deviceId: existing.deviceId,
        },
        ipAddress: context.ipAddress ?? null,
        userAgent: context.userAgent ?? null,
        requestId: context.requestId ?? null,
      });

      throw new UnauthorizedException({
        code: 'REFRESH_TOKEN_REUSED',
        message: 'Refresh token reuse detected. All sessions in this family have been revoked.',
      });
    }

    if (existing.expiresAt <= now) {
      await this.prismaService.db.session.update({
        where: { id: existing.id },
        data: { revokedAt: now, revokedReason: 'EXPIRED' },
      });
      throw new UnauthorizedException({
        code: 'REFRESH_TOKEN_EXPIRED',
        message: 'Session has expired. Please sign in again.',
      });
    }

    if (
      existing.isAdminSession &&
      now.getTime() - existing.lastActivityAt.getTime() > ADMIN_IDLE_TIMEOUT_MS
    ) {
      await this.prismaService.db.session.update({
        where: { id: existing.id },
        data: { revokedAt: now, revokedReason: 'ADMIN_IDLE_TIMEOUT' },
      });
      throw new UnauthorizedException({
        code: 'ADMIN_SESSION_IDLE_TIMEOUT',
        message: 'Admin session expired due to inactivity.',
      });
    }

    if (existing.user.status !== UserStatus.ACTIVE) {
      await this.revokeAllUserSessions(existing.userId, 'ACCOUNT_SUSPENDED');
      throw new UnauthorizedException({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Your account has been suspended.',
      });
    }

    const nextRawRefreshToken = this.cryptoService.generateRandomToken(48);
    const nextHash = this.cryptoService.sha256Hex(nextRawRefreshToken);
    const ttlSeconds = existing.isAdminSession
      ? ADMIN_REFRESH_TTL_SECONDS
      : PUBLIC_REFRESH_TTL_SECONDS;
    const nextExpiresAt = existing.isAdminSession
      ? existing.expiresAt // Preserve absolute admin session ceiling
      : new Date(Date.now() + ttlSeconds * 1000);

    const nextSession = await this.prismaService.db.$transaction(async (tx) => {
      const updated = await tx.session.updateMany({
        where: {
          id: existing.id,
          rotatedAt: null,
          revokedAt: null,
        },
        data: {
          rotatedAt: now,
          revokedAt: now,
          revokedReason: 'ROTATED',
        },
      });

      if (updated.count === 0) {
        // Concurrent rotation race lost: revoke family immediately
        await tx.session.updateMany({
          where: { familyId: existing.familyId, revokedAt: null },
          data: { revokedAt: now, revokedReason: 'REFRESH_TOKEN_REUSE_DETECTED' },
        });
        throw new UnauthorizedException({
          code: 'REFRESH_TOKEN_REUSED',
          message: 'Refresh token reuse detected. Please sign in again.',
        });
      }

      return tx.session.create({
        data: {
          userId: existing.userId,
          familyId: existing.familyId,
          refreshTokenHash: nextHash,
          deviceId: existing.deviceId,
          deviceName: existing.deviceName,
          ipAddress: context.ipAddress ?? existing.ipAddress,
          userAgent: context.userAgent ?? existing.userAgent,
          isAdminSession: existing.isAdminSession,
          lastActivityAt: now,
          expiresAt: nextExpiresAt,
        },
      });
    });

    const accessToken = this.tokenService.signAccessToken({
      sub: existing.userId,
      sid: nextSession.id,
      role: existing.user.role,
      aud: existing.isAdminSession ? 'admin' : 'public',
    });

    return {
      userId: existing.userId,
      role: existing.user.role,
      sessionId: nextSession.id,
      accessToken,
      refreshToken: nextRawRefreshToken,
      expiresAt: nextExpiresAt.toISOString(),
    };
  }

  async revokeSession(sessionId: string, userId: string, reason = 'USER_LOGOUT'): Promise<void> {
    await this.prismaService.db.session.updateMany({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
  }

  async revokeAllUserSessions(userId: string, reason = 'LOGOUT_ALL'): Promise<number> {
    const result = await this.prismaService.db.session.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
    return result.count;
  }

  async listActiveSessions(userId: string) {
    return this.prismaService.db.session.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        deviceId: true,
        deviceName: true,
        ipAddress: true,
        isAdminSession: true,
        lastActivityAt: true,
        expiresAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
