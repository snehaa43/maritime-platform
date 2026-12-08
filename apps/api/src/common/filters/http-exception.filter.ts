import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { type Response } from 'express';
import { type RequestWithId } from '../middleware/request-id.middleware';

export interface ApiErrorEnvelope {
  success: false;
  error: {
    statusCode: number;
    code: string;
    message: string;
    details?: unknown;
  };
  meta: {
    timestamp: string;
    path: string;
    requestId: string;
  };
}

@Catch()
export class GlobalHttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalHttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithId>();
    const requestId = request.requestId ?? 'unknown';

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message = 'An unexpected internal error occurred.';
    let details: unknown;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        code = HttpStatus[statusCode] ?? 'HTTP_ERROR';
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const record = exceptionResponse as Record<string, unknown>;
        const rawMessage = record['message'];

        if (Array.isArray(rawMessage)) {
          message = 'Validation failed';
          details = rawMessage;
        } else if (typeof rawMessage === 'string') {
          message = rawMessage;
        } else {
          message = exception.message;
        }

        if (typeof record['code'] === 'string') {
          code = record['code'];
        } else {
          code = HttpStatus[statusCode] ?? 'HTTP_ERROR';
        }

        if (record['details'] !== undefined) {
          details = record['details'];
        }
      }
    } else if (exception instanceof Error) {
      this.logger.error(
        `Unhandled error on ${request.method} ${request.url} [${requestId}]: ${exception.message}`,
        exception.stack,
      );
    } else {
      this.logger.error(
        `Unknown non-Error exception on ${request.method} ${request.url} [${requestId}]`,
      );
    }

    const body: ApiErrorEnvelope = {
      success: false,
      error: {
        statusCode,
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
      meta: {
        timestamp: new Date().toISOString(),
        path: request.url,
        requestId,
      },
    };

    response.status(statusCode).json(body);
  }
}
