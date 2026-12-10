import { Injectable } from '@nestjs/common';
import { type Prisma, type UserRole } from '@maritime/db';
import { PrismaService } from '../prisma/prisma.service';

export interface AuditEntryInput {
  actorUserId?: string | null;
  actorRole?: UserRole | null;
  action: string;
  resource: string;
  targetId?: string | null;
  beforeData?: Prisma.InputJsonValue;
  afterData?: Prisma.InputJsonValue;
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

/**
 * Append-only audit log writer. Never updates or deletes audit records.
 */
@Injectable()
export class AuditService {
  constructor(private readonly prismaService: PrismaService) {}

  async log(entry: AuditEntryInput): Promise<void> {
    await this.prismaService.db.auditLog.create({
      data: {
        actorUserId: entry.actorUserId ?? null,
        actorRole: entry.actorRole ?? null,
        action: entry.action,
        resource: entry.resource,
        targetId: entry.targetId ?? null,
        ...(entry.beforeData !== undefined ? { beforeData: entry.beforeData } : {}),
        ...(entry.afterData !== undefined ? { afterData: entry.afterData } : {}),
        ipAddress: entry.ipAddress ?? null,
        userAgent: entry.userAgent ?? null,
        requestId: entry.requestId ?? null,
      },
    });
  }
}
