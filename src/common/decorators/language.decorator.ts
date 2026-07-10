import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { SupportedLanguage } from '../i18n/i18n.service';
import { resolveRequestLanguage } from '../i18n/language.resolver';

interface RequestWithHeaders {
  query?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
}

export const Language = createParamDecorator(
  (_data: unknown, context: ExecutionContext): SupportedLanguage => {
    const request = context.switchToHttp().getRequest<RequestWithHeaders>();
    return resolveRequestLanguage(request);
  },
);
