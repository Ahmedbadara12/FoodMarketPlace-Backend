import { UserRole } from '../../users/entities/user.entity';

export enum Permission {
  USERS_READ = 'users:read',
  USERS_MANAGE = 'users:manage',
  STORES_MANAGE = 'stores:manage',
  ORDERS_MANAGE = 'orders:manage',
  PAYMENTS_MANAGE = 'payments:manage',
  SUPPORT_READ = 'support:read',
  SUPPORT_MANAGE = 'support:manage',
  PAYOUTS_READ = 'payouts:read',
  PAYOUTS_MANAGE = 'payouts:manage',
  LOYALTY_READ = 'loyalty:read',
  LOYALTY_MANAGE = 'loyalty:manage',
  COMMUNICATIONS_READ = 'communications:read',
  COMMUNICATIONS_MANAGE = 'communications:manage',
  JOBS_READ = 'jobs:read',
  JOBS_MANAGE = 'jobs:manage',
  MONITORING_READ = 'monitoring:read',
  MONITORING_MANAGE = 'monitoring:manage',
  REVIEWS_CREATE = 'reviews:create',
  AUDIT_READ = 'audit:read',
}

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.SUPERADMIN]: Object.values(Permission),
  [UserRole.ADMIN]: Object.values(Permission),
  [UserRole.MERCHANT]: [Permission.STORES_MANAGE, Permission.ORDERS_MANAGE],
  [UserRole.CONSUMER]: [Permission.REVIEWS_CREATE],
};
