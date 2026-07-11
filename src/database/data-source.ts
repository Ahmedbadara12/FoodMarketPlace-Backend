import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { type PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { CartItem } from '../modules/carts/entities/cart-item.entity';
import { Cart } from '../modules/carts/entities/cart.entity';
import { Category } from '../modules/categories/entities/category.entity';
import { AuditLog } from '../modules/audit/entities/audit-log.entity';
import { FoodItem } from '../modules/food-items/entities/food-item.entity';
import { MerchantApplication } from '../modules/merchant-applications/entities/merchant-application.entity';
import { MerchantStore } from '../modules/merchant-stores/entities/merchant-store.entity';
import { StoreStaff } from '../modules/merchant-stores/entities/store-staff.entity';
import { Order } from '../modules/orders/entities/order.entity';
import { Payment } from '../modules/payments/entities/payment.entity';
import { RbacPermission } from '../modules/rbac/entities/rbac-permission.entity';
import { RbacRole } from '../modules/rbac/entities/rbac-role.entity';
import { RolePermission } from '../modules/rbac/entities/role-permission.entity';
import { UserRoleAssignment } from '../modules/rbac/entities/user-role-assignment.entity';
import { Review } from '../modules/reviews/entities/review.entity';
import { SurpriseBag } from '../modules/surprise-bags/entities/surprise-bag.entity';
import { User } from '../modules/users/entities/user.entity';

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
    Payment,
    Review,
    RbacRole,
    RbacPermission,
    RolePermission,
    UserRoleAssignment,
    AuditLog,
  ],
  migrations: [`${__dirname}/migrations/*{.ts,.js}`],
  synchronize: false,
  logging: process.env.NODE_ENV !== 'production' && process.env.TYPEORM_LOGGING === 'true',
};

export default new DataSource(appDataSourceOptions);
