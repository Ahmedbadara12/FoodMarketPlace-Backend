import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { type PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { CartItem } from '../modules/carts/entities/cart-item.entity';
import { Cart } from '../modules/carts/entities/cart.entity';
import { Category } from '../modules/categories/entities/category.entity';
import { AuditLog } from '../modules/audit/entities/audit-log.entity';
import { FoodItem } from '../modules/food-items/entities/food-item.entity';
import { AlertRule } from '../modules/monitoring/entities/alert-rule.entity';
import { SystemIncident } from '../modules/monitoring/entities/system-incident.entity';
import { MerchantApplication } from '../modules/merchant-applications/entities/merchant-application.entity';
import { MerchantStore } from '../modules/merchant-stores/entities/merchant-store.entity';
import { StoreStaff } from '../modules/merchant-stores/entities/store-staff.entity';
import { NotificationCampaign } from '../modules/notifications/entities/notification-campaign.entity';
import { NotificationPreference } from '../modules/notifications/entities/notification-preference.entity';
import { NotificationRecord } from '../modules/notifications/entities/notification-record.entity';
import { NotificationSuppression } from '../modules/notifications/entities/notification-suppression.entity';
import { NotificationTemplate } from '../modules/notifications/entities/notification-template.entity';
import { Order } from '../modules/orders/entities/order.entity';
import { OrderTrackingEvent } from '../modules/logistics/entities/order-tracking-event.entity';
import { Payment } from '../modules/payments/entities/payment.entity';
import { MerchantLedgerEntry } from '../modules/payouts/entities/merchant-ledger-entry.entity';
import { MerchantPayout } from '../modules/payouts/entities/merchant-payout.entity';
import { RbacPermission } from '../modules/rbac/entities/rbac-permission.entity';
import { RbacRole } from '../modules/rbac/entities/rbac-role.entity';
import { RolePermission } from '../modules/rbac/entities/role-permission.entity';
import { UserRoleAssignment } from '../modules/rbac/entities/user-role-assignment.entity';
import { Review } from '../modules/reviews/entities/review.entity';
import { SurpriseBag } from '../modules/surprise-bags/entities/surprise-bag.entity';
import { SupportMessage } from '../modules/support/entities/support-message.entity';
import { SupportTicket } from '../modules/support/entities/support-ticket.entity';
import { User } from '../modules/users/entities/user.entity';
import { JobQueue } from '../modules/jobs/entities/job-queue.entity';
import { LoyaltyAccount } from '../modules/loyalty/entities/loyalty-account.entity';
import { LoyaltyEvent } from '../modules/loyalty/entities/loyalty-event.entity';
import { Referral } from '../modules/loyalty/entities/referral.entity';

export const appDataSourceOptions: PostgresConnectionOptions = {
  type: 'postgres',
  host: process.env.DATABASE_HOST ?? 'localhost',
  port: Number(process.env.DATABASE_PORT ?? 5432),
  username: process.env.DATABASE_USER ?? 'postgres',
  password: process.env.DATABASE_PASSWORD ?? 'postgres',
  database: process.env.DATABASE_NAME ?? 'food_rescue_marketplace',
  ssl:
    process.env.DATABASE_SSL === 'true'
      ? {
          rejectUnauthorized: false,
        }
      : false,
  entities: [
    User,
    MerchantApplication,
    MerchantStore,
    StoreStaff,
    Category,
    FoodItem,
    SurpriseBag,
    Cart,
    CartItem,
    Order,
    OrderTrackingEvent,
    Payment,
    MerchantPayout,
    MerchantLedgerEntry,
    Review,
    RbacRole,
    RbacPermission,
    RolePermission,
    UserRoleAssignment,
    AuditLog,
    SupportTicket,
    SupportMessage,
    LoyaltyAccount,
    LoyaltyEvent,
    Referral,
    NotificationPreference,
    NotificationRecord,
    NotificationTemplate,
    NotificationCampaign,
    NotificationSuppression,
    JobQueue,
    SystemIncident,
    AlertRule,
  ],
  migrations: [`${__dirname}/migrations/*{.ts,.js}`],
  synchronize: false,
  logging: process.env.NODE_ENV !== 'production' && process.env.TYPEORM_LOGGING === 'true',
};

export default new DataSource(appDataSourceOptions);
