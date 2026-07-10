import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { SupportedLanguage } from '../i18n/i18n.service';
import { resolveRequestLanguage } from '../i18n/language.resolver';
import { resolveRequestId } from './request-id.util';

interface HttpRequestLike {
  path?: string;
  url?: string;
  query?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
  requestId?: string;
}

interface HttpResponseLike {
  status(statusCode: number): HttpResponseLike;
  json(body: unknown): void;
}

interface ErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta: {
    path: string;
    language: SupportedLanguage;
    requestId: string;
    timestamp: string;
  };
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<HttpRequestLike>();
    const response = http.getResponse<HttpResponseLike>();
    const status = exception instanceof HttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    response.status(status).json(this.toEnvelope(exception, status, request));
  }

  private toEnvelope(exception: unknown, status: number, request: HttpRequestLike): ErrorEnvelope {
    const exceptionResponse = exception instanceof HttpException
      ? exception.getResponse()
      : 'Internal server error';
    const message = this.resolveMessage(exceptionResponse);
    const details = this.resolveDetails(exceptionResponse);
    const path = request.path ?? request.url ?? '';

    return {
      success: false,
      error: {
        code: this.toErrorCode(status),
        message,
        ...(details ? { details } : {}),
      },
      meta: {
        path,
        language: resolveRequestLanguage(request),
        requestId: resolveRequestId(request),
        timestamp: new Date().toISOString(),
      },
    };
  }

  private resolveMessage(exceptionResponse: string | object): string {
    if (typeof exceptionResponse === 'string') {
      return exceptionResponse;
    }

    if ('message' in exceptionResponse) {
      const message = exceptionResponse.message;

      if (Array.isArray(message)) {
        return message[0] ?? 'Request failed';
      }

      if (typeof message === 'string') {
        return message;
      }
    }

    return 'Request failed';
  }

  private resolveDetails(exceptionResponse: string | object): unknown {
    if (typeof exceptionResponse === 'string' || !('message' in exceptionResponse)) {
      return undefined;
    }

    return Array.isArray(exceptionResponse.message) ? exceptionResponse.message : undefined;
  }

  private toErrorCode(status: number): string {
    return HttpStatus[status]?.toString() ?? 'UNKNOWN_ERROR';
  }
}
