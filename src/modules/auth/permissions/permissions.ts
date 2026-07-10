import { UserRole } from '../../users/entities/user.entity';

export enum Permission {
  USERS_READ = 'users:read',
  USERS_MANAGE = 'users:manage',
  STORES_MANAGE = 'stores:manage',
  ORDERS_MANAGE = 'orders:manage',
  PAYMENTS_MANAGE = 'payments:manage',
  REVIEWS_CREATE = 'reviews:create',
  AUDIT_READ = 'audit:read',
}

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.SUPERADMIN]: Object.values(Permission),
  [UserRole.ADMIN]: Object.values(Permission),
  [UserRole.MERCHANT]: [Permission.STORES_MANAGE, Permission.ORDERS_MANAGE],
  [UserRole.CONSUMER]: [Permission.REVIEWS_CREATE],
};
