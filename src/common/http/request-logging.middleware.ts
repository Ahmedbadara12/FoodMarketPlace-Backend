import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { resolveRequestId } from './request-id.util';

interface RequestLike {
  method?: string;
  originalUrl?: string;
  url?: string;
  ip?: string;
  socket?: {
    remoteAddress?: string;
  };
  requestId?: string;
  headers?: Record<string, string | string[] | undefined>;
}

interface ResponseLike {
  statusCode?: number;
  on(event: 'finish', listener: () => void): void;
}

interface LoggerLike {
  log(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

type NextFunction = () => void;

@Injectable()
export class RequestLoggingMiddleware implements NestMiddleware {
  constructor(private readonly logger: LoggerLike = new Logger(RequestLoggingMiddleware.name)) {}

  use = (request: RequestLike, response: ResponseLike, next: NextFunction): void => {
    const startedAt = Date.now();

    response.on('finish', () => {
      const statusCode = response.statusCode ?? 0;
      const message = JSON.stringify({
        event: 'http.request',
        requestId: resolveRequestId(request),
        method: request.method ?? 'UNKNOWN',
        path: request.originalUrl ?? request.url ?? '',
        statusCode,
        durationMs: Date.now() - startedAt,
        ip: request.ip ?? request.socket?.remoteAddress ?? null,
        userAgent: this.headerValue(request.headers?.['user-agent']),
      });

      if (statusCode >= 500) {
        this.logger.error(message);
        return;
      }

      if (statusCode >= 400) {
        this.logger.warn(message);
        return;
      }

      this.logger.log(message);
    });

    next();
  };

  private headerValue(value: string | string[] | undefined): string | null {
    if (Array.isArray(value)) {
      return value[0] ?? null;
    }

    return value ?? null;
  }
}
