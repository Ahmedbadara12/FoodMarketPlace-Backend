import { Injectable } from '@nestjs/common';
import { resolveLanguage } from './language.resolver';

export type SupportedLanguage = 'en' | 'ar';

type TranslationKey =
  | 'store.notFound'
  | 'store.forbidden'
  | 'store.deleteBlocked'
  | 'bag.notFound'
  | 'bag.forbidden'
  | 'bag.unavailable'
  | 'cart.empty'
  | 'cart.forbidden'
  | 'cart.itemNotFound'
  | 'cart.mixedStore'
  | 'category.notFound'
  | 'category.forbidden'
  | 'category.deleteBlocked'
  | 'category.itemDeleteBlocked'
  | 'item.notFound'
  | 'item.forbidden'
  | 'order.notFound'
  | 'order.quantityUnavailable'
  | 'order.notClaimable'
  | 'order.notCancellable'
  | 'order.invalidQr'
  | 'order.forbiddenClaim'
  | 'order.pickupWindowClosed'
  | 'payment.forbidden'
  | 'payment.orderNotPayable'
  | 'payment.duplicate'
  | 'payment.notFound'
  | 'payment.notConfirmable'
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
    'cart.empty': 'Cart is empty',
    'cart.forbidden': 'You cannot access this cart',
    'cart.itemNotFound': 'Cart item not found',
    'cart.mixedStore': 'Cart contains items from another store',
    'category.notFound': 'Category not found',
    'category.forbidden': 'You cannot manage categories for this store',
    'category.deleteBlocked': 'Category has active surprise bags. Reassign or expire them first',
    'category.itemDeleteBlocked': 'Category has active items. Reassign or deactivate them first',
    'item.notFound': 'Item not found',
    'item.forbidden': 'You cannot manage items for this store',
    'order.notFound': 'Order not found',
    'order.quantityUnavailable': 'Requested quantity is not available',
    'order.notClaimable': 'Order cannot be claimed',
    'order.notCancellable': 'Order cannot be cancelled',
    'order.invalidQr': 'Invalid QR code',
    'order.forbiddenClaim': 'You cannot claim orders for this store',
    'order.pickupWindowClosed': 'Order can only be claimed during the store pickup window',
    'payment.forbidden': 'You cannot pay for this order',
    'payment.orderNotPayable': 'This order cannot be paid',
    'payment.duplicate': 'An active payment already exists for this order',
    'payment.notFound': 'Payment not found',
    'payment.notConfirmable': 'Payment cannot be confirmed',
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
    'cart.empty': 'السلة فارغة',
    'cart.forbidden': 'لا يمكنك الوصول إلى هذه السلة',
    'cart.itemNotFound': 'عنصر السلة غير موجود',
    'cart.mixedStore': 'السلة تحتوي على منتجات من متجر آخر',
    'category.notFound': 'الفئة غير موجودة',
    'category.forbidden': 'لا يمكنك إدارة فئات هذا المتجر',
    'category.deleteBlocked': 'تحتوي الفئة على حقائب مفاجآت نشطة. أعد تعيينها أو أنهها أولاً',
    'category.itemDeleteBlocked': 'تحتوي الفئة على عناصر نشطة. أعد تعيينها أو عطّلها أولاً',
    'item.notFound': 'العنصر غير موجود',
    'item.forbidden': 'لا يمكنك إدارة عناصر هذا المتجر',
    'order.notFound': 'الطلب غير موجود',
    'order.quantityUnavailable': 'الكمية المطلوبة غير متاحة',
    'order.notClaimable': 'لا يمكن استلام هذا الطلب',
    'order.notCancellable': 'لا يمكن إلغاء هذا الطلب',
    'order.invalidQr': 'رمز الاستلام غير صحيح',
    'order.forbiddenClaim': 'لا يمكنك استلام طلبات هذا المتجر',
    'order.pickupWindowClosed': 'يمكن استلام الطلب فقط خلال وقت الاستلام المحدد للمتجر',
    'payment.forbidden': 'لا يمكنك دفع هذا الطلب',
    'payment.orderNotPayable': 'لا يمكن دفع هذا الطلب',
    'payment.duplicate': 'يوجد دفع نشط بالفعل لهذا الطلب',
    'payment.notFound': 'الدفع غير موجود',
    'payment.notConfirmable': 'لا يمكن تأكيد هذا الدفع',
    'review.forbidden': 'لا يمكنك تقييم هذا الطلب',
    'review.orderNotClaimed': 'لا يمكن تقييم الطلب قبل استلامه',
    'review.duplicate': 'تم تقييم هذا الطلب من قبل',
    'auth.forbidden': 'ليس لديك صلاحية لتنفيذ هذا الإجراء',
  },
};

@Injectable()
export class I18nService {
  resolveLanguage(acceptLanguageHeader: string | undefined): SupportedLanguage {
    return resolveLanguage(acceptLanguageHeader);
  }

  translate(key: TranslationKey, language: SupportedLanguage = 'en'): string {
    return translations[language]?.[key] ?? translations.en[key];
  }
}
