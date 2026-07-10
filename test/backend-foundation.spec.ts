import 'reflect-metadata';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { getMetadataArgsStorage } from 'typeorm';
import { AppModule } from '../src/app.module';
import { appDataSourceOptions } from '../src/database/data-source';
import { AuditModule } from '../src/modules/audit/audit.module';
import { CartsModule } from '../src/modules/carts/carts.module';
import { CategoriesModule } from '../src/modules/categories/categories.module';
import { Category } from '../src/modules/categories/entities/category.entity';
import { FoodItem } from '../src/modules/food-items/entities/food-item.entity';
import { FoodItemsModule } from '../src/modules/food-items/food-items.module';
import { StoreStaff } from '../src/modules/merchant-stores/entities/store-staff.entity';
import { MerchantStoresModule } from '../src/modules/merchant-stores/merchant-stores.module';
import { OrdersModule } from '../src/modules/orders/orders.module';
import { PaymentsModule } from '../src/modules/payments/payments.module';
import { RbacPermission } from '../src/modules/rbac/entities/rbac-permission.entity';
import { RbacRole } from '../src/modules/rbac/entities/rbac-role.entity';
import { RolePermission } from '../src/modules/rbac/entities/role-permission.entity';
import { UserRoleAssignment } from '../src/modules/rbac/entities/user-role-assignment.entity';
import { RbacModule } from '../src/modules/rbac/rbac.module';
import { ReviewsModule } from '../src/modules/reviews/reviews.module';
import { SurpriseBagsModule } from '../src/modules/surprise-bags/surprise-bags.module';
import { UsersModule } from '../src/modules/users/users.module';

describe('backend foundation', () => {
  it('registers the root module with database and all feature modules', () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, AppModule) as unknown[];

    expect(imports).toContain(UsersModule);
    expect(imports).toContain(CartsModule);
    expect(imports).toContain(CategoriesModule);
    expect(imports).toContain(FoodItemsModule);
    expect(imports).toContain(MerchantStoresModule);
    expect(imports).toContain(SurpriseBagsModule);
    expect(imports).toContain(OrdersModule);
    expect(imports).toContain(PaymentsModule);
    expect(imports).toContain(RbacModule);
    expect(imports).toContain(ReviewsModule);
    expect(imports).toContain(AuditModule);
    expect(imports.some((moduleImport) => typeof moduleImport === 'object')).toBe(true);
  });

  it('registers core entities and lookup indexes in TypeORM metadata', () => {
    expect(appDataSourceOptions.type).toBe('postgres');
    expect(appDataSourceOptions.entities).toContain(Category);
    expect(appDataSourceOptions.entities).toContain(FoodItem);
    expect(appDataSourceOptions.entities).toContain(StoreStaff);
    expect(appDataSourceOptions.entities).toContain(RbacRole);
    expect(appDataSourceOptions.entities).toContain(RbacPermission);
    expect(appDataSourceOptions.entities).toContain(RolePermission);
    expect(appDataSourceOptions.entities).toContain(UserRoleAssignment);
    expect(appDataSourceOptions.entities).toHaveLength(16);

    const indexNames = getMetadataArgsStorage().indices.map((index) => index.name);
    expect(indexNames).toContain('idx_merchant_stores_latitude_longitude');
    expect(indexNames).toContain('idx_carts_consumer_active_unique');
    expect(indexNames).toContain('idx_cart_items_cart_bag_unique');
    expect(indexNames).toContain('idx_categories_store_id');
    expect(indexNames).toContain('idx_categories_store_name_unique');
    expect(indexNames).toContain('idx_food_items_store_id');
    expect(indexNames).toContain('idx_food_items_category_id');
    expect(indexNames).toContain('idx_food_items_store_active');
    expect(indexNames).toContain('idx_store_staff_store_user_unique');
    expect(indexNames).toContain('idx_store_staff_user_active');
    expect(indexNames).toContain('idx_orders_status_created_at');
    expect(indexNames).toContain('idx_orders_status_expires_at');
    expect(indexNames).toContain('idx_payments_order_id_unique');
    expect(indexNames).toContain('idx_reviews_order_id_unique');
    expect(indexNames).toContain('idx_rbac_roles_key_unique');
    expect(indexNames).toContain('idx_rbac_permissions_key_unique');
    expect(indexNames).toContain('idx_audit_logs_actor_created_at');
    expect(indexNames).toContain('idx_audit_logs_resource');
  });
});
