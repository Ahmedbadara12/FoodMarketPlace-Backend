import { Throttle } from '@nestjs/throttler';

export const AUTH_RATE_LIMIT = { limit: 5, ttl: 60_000 };
export const PASSWORD_RESET_RATE_LIMIT = { limit: 3, ttl: 600_000 };
export const DISCOVERY_RATE_LIMIT = { limit: 60, ttl: 60_000 };
export const UPLOAD_RATE_LIMIT = { limit: 10, ttl: 60_000 };
export const ORDER_PAYMENT_RATE_LIMIT = { limit: 20, ttl: 60_000 };
export const ADMIN_RATE_LIMIT = { limit: 30, ttl: 60_000 };

export const AuthRateLimit = () => Throttle({ default: AUTH_RATE_LIMIT });
export const PasswordResetRateLimit = () => Throttle({ default: PASSWORD_RESET_RATE_LIMIT });
export const DiscoveryRateLimit = () => Throttle({ default: DISCOVERY_RATE_LIMIT });
export const UploadRateLimit = () => Throttle({ default: UPLOAD_RATE_LIMIT });
export const OrderPaymentRateLimit = () => Throttle({ default: ORDER_PAYMENT_RATE_LIMIT });
export const AdminRateLimit = () => Throttle({ default: ADMIN_RATE_LIMIT });
