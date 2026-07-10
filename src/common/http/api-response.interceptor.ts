import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { SupportedLanguage } from '../i18n/i18n.service';
import { resolveRequestLanguage } from '../i18n/language.resolver';
import { resolveRequestId } from './request-id.util';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta: {
    path: string;
    language: SupportedLanguage;
    requestId: string;
    timestamp: string;
  };
}

interface HttpRequestLike {
  path?: string;
  url?: string;
  query?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
  requestId?: string;
}

@Injectable()
export class ApiResponseInterceptor<T> implements NestInterceptor<T, ApiSuccessResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<ApiSuccessResponse<T>> {
    const request = context.switchToHttp().getRequest<HttpRequestLike>();
    const path = request.path ?? request.url ?? '';
    const language = resolveRequestLanguage(request);

    return next.handle().pipe(
      map((data) => ({
        success: true as const,
        data,
        meta: {
          path,
          language,
          requestId: resolveRequestId(request),
          timestamp: new Date().toISOString(),
        },
      })),
    );
  }
}
