import { Injectable } from '@nestjs/common';

export type SupportedLanguage = 'en' | 'ar';

type TranslationKey =
  | 'store.notFound'
  | 'store.forbidden'
  | 'store.deleteBlocked'
  | 'bag.notFound'
  | 'bag.forbidden'
  | 'bag.unavailable'
  | 'order.notFound'
  | 'order.quantityUnavailable'
  | 'order.notClaimable'
  | 'order.invalidQr'
  | 'order.forbiddenClaim'
  | 'review.forbidden'
  | 'review.orderNotClaimed'
  | 'review.duplicate'
  | 'auth.forbidden';

const translations: Record<SupportedLanguage, Record<TranslationKey, string>> = {
  en: {
    'store.notFound': 'Store not found',
    'store.forbidden': 'You cannot access this store',
    'store.deleteBlocked': 'Store cannot be deleted after receiving orders',
    'bag.notFound': 'Surprise bag not found',
    'bag.forbidden': 'You cannot manage surprise bags for this store',
    'bag.unavailable': 'This surprise bag is no longer available',
    'order.notFound': 'Order not found',
    'order.quantityUnavailable': 'Requested quantity is not available',
    'order.notClaimable': 'Order cannot be claimed',
    'order.invalidQr': 'Invalid QR code',
    'order.forbiddenClaim': 'You cannot claim orders for this store',
    'review.forbidden': 'You cannot review this order',
    'review.orderNotClaimed': 'Order must be claimed before it can be reviewed',
    'review.duplicate': 'Order has already been reviewed',
    'auth.forbidden': 'You do not have permission to perform this action',
  },
  ar: {
    'store.notFound': 'المتجر غير موجود',
    'store.forbidden': 'لا يمكنك الوصول إلى هذا المتجر',
    'store.deleteBlocked': 'لا يمكن حذف المتجر بعد استلام طلبات',
    'bag.notFound': 'حقيبة المفاجآت غير موجودة',
    'bag.forbidden': 'لا يمكنك إدارة حقائب المفاجآت لهذا المتجر',
    'bag.unavailable': 'حقيبة المفاجآت لم تعد متاحة',
    'order.notFound': 'الطلب غير موجود',
    'order.quantityUnavailable': 'الكمية المطلوبة غير متاحة',
    'order.notClaimable': 'لا يمكن استلام هذا الطلب',
    'order.invalidQr': 'رمز الاستلام غير صحيح',
    'order.forbiddenClaim': 'لا يمكنك استلام طلبات هذا المتجر',
    'review.forbidden': 'لا يمكنك تقييم هذا الطلب',
    'review.orderNotClaimed': 'لا يمكن تقييم الطلب قبل استلامه',
    'review.duplicate': 'تم تقييم هذا الطلب من قبل',
    'auth.forbidden': 'ليس لديك صلاحية لتنفيذ هذا الإجراء',
  },
};

@Injectable()
export class I18nService {
  resolveLanguage(acceptLanguageHeader: string | undefined): SupportedLanguage {
    if (!acceptLanguageHeader) {
      return 'en';
    }

    const preferredLanguage = acceptLanguageHeader.toLowerCase().split(',')[0]?.trim();

    return preferredLanguage?.startsWith('ar') ? 'ar' : 'en';
  }

  translate(key: TranslationKey, language: SupportedLanguage = 'en'): string {
    return translations[language]?.[key] ?? translations.en[key];
  }
}
