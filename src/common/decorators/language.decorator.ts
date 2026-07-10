import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { SupportedLanguage } from '../i18n/i18n.service';

interface RequestWithHeaders {
  headers: {
    'accept-language'?: string;
  };
}

export const Language = createParamDecorator(
  (_data: unknown, context: ExecutionContext): SupportedLanguage => {
    const request = context.switchToHttp().getRequest<RequestWithHeaders>();
    const header = request.headers['accept-language']?.toLowerCase() ?? '';

    return header.startsWith('ar') ? 'ar' : 'en';
  },
);
