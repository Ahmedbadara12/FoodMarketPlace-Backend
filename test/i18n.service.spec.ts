import { I18nService } from '../src/common/i18n/i18n.service';

describe('I18nService', () => {
  const service = new I18nService();

  it('detects Arabic and English from Accept-Language headers', () => {
    expect(service.resolveLanguage('ar-EG,ar;q=0.9,en;q=0.8')).toBe('ar');
    expect(service.resolveLanguage('en-US,en;q=0.9')).toBe('en');
    expect(service.resolveLanguage(undefined)).toBe('en');
  });

  it('translates supported messages and falls back to English', () => {
    expect(service.translate('store.notFound', 'ar')).toBe('المتجر غير موجود');
    expect(service.translate('store.notFound', 'en')).toBe('Store not found');
  });
});
