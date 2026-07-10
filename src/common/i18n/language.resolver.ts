import { SupportedLanguage } from './i18n.service';

interface LanguageRequestLike {
  query?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
}

export function resolveRequestLanguage(request: LanguageRequestLike): SupportedLanguage {
  const queryLanguage = firstString(request.query?.lang);
  const explicitHeaderLanguage = firstString(request.headers?.['x-language']);
  const acceptLanguage = firstString(request.headers?.['accept-language']);

  return resolveLanguage(queryLanguage ?? explicitHeaderLanguage ?? acceptLanguage);
}

export function resolveLanguage(language: string | undefined): SupportedLanguage {
  if (!language) {
    return 'en';
  }

  const normalized = language.toLowerCase().split(',')[0]?.trim();

  return normalized?.startsWith('ar') ? 'ar' : 'en';
}

function firstString(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    return typeof value[0] === 'string' ? value[0] : undefined;
  }

  return typeof value === 'string' ? value : undefined;
}
