import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { type UserRole } from '@maritime/db';
import { type Request } from 'express';

export interface AuthenticatedPrincipal {
  userId: string;
  sessionId: string;
  role: UserRole;
  isAdminSession: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedPrincipal;
  requestId?: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedPrincipal => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.user) {
      throw new Error('CurrentUser decorator requires an authenticated request.');
    }
    return request.user;
  },
);
