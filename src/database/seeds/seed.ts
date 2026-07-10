import 'reflect-metadata';
import * as bcrypt from 'bcrypt';
import dataSource from '../data-source';
import { Category } from '../../modules/categories/entities/category.entity';
import { FoodItem } from '../../modules/food-items/entities/food-item.entity';
import { MerchantStore } from '../../modules/merchant-stores/entities/merchant-store.entity';
import { RbacRole } from '../../modules/rbac/entities/rbac-role.entity';
import { UserRoleAssignment } from '../../modules/rbac/entities/user-role-assignment.entity';
import { SurpriseBag, SurpriseBagStatus } from '../../modules/surprise-bags/entities/surprise-bag.entity';
import { User } from '../../modules/users/entities/user.entity';
import { egyptSeedData } from './egypt-seed-data';

async function seed(): Promise<void> {
  await dataSource.initialize();

  const usersRepository = dataSource.getRepository(User);
  const storesRepository = dataSource.getRepository(MerchantStore);
  const categoriesRepository = dataSource.getRepository(Category);
  const itemsRepository = dataSource.getRepository(FoodItem);
  const bagsRepository = dataSource.getRepository(SurpriseBag);
  const rolesRepository = dataSource.getRepository(RbacRole);
  const userRolesRepository = dataSource.getRepository(UserRoleAssignment);
  const userByEmail = new Map<string, User>();

  for (const seedUser of egyptSeedData.users) {
    let user = await usersRepository.findOne({ where: { email: seedUser.email } });

    if (!user) {
      user = await usersRepository.save(
        usersRepository.create({
          ...seedUser,
          password: await bcrypt.hash(seedUser.password, 12),
        }),
      );
    }

    userByEmail.set(seedUser.email, user);

    const role = await rolesRepository.findOne({ where: { key: seedUser.role } });
    if (role) {
      const existingAssignment = await userRolesRepository.findOne({
        where: { userId: user.id, roleId: role.id },
      });

      if (!existingAssignment) {
        await userRolesRepository.save(userRolesRepository.create({ userId: user.id, roleId: role.id }));
      }
    }
  }

  for (const seedStore of egyptSeedData.stores) {
    const owner = userByEmail.get(seedStore.ownerEmail);

    if (!owner) {
      throw new Error(`Missing seed owner: ${seedStore.ownerEmail}`);
    }

    const existingStore = await storesRepository.findOne({
      where: { storeName: seedStore.storeName },
    });

    if (!existingStore) {
      await storesRepository.save(
        storesRepository.create({
          userId: owner.id,
          storeName: seedStore.storeName,
          logoUrl: seedStore.logoUrl,
          latitude: seedStore.latitude,
          longitude: seedStore.longitude,
          address: seedStore.address,
          isVerified: seedStore.isVerified,
          pickupStart: seedStore.pickupStart,
          pickupEnd: seedStore.pickupEnd,
        }),
      );
    }
  }

  for (const seedCategory of egyptSeedData.categories) {
    const store = await storesRepository.findOne({ where: { storeName: seedCategory.storeName } });

    if (!store) {
      throw new Error(`Missing seed store: ${seedCategory.storeName}`);
    }

    const existingCategory = await categoriesRepository.findOne({
      where: { storeId: store.id, name: seedCategory.name },
    });

    if (!existingCategory) {
      await categoriesRepository.save(
        categoriesRepository.create({
          storeId: store.id,
          name: seedCategory.name,
        }),
      );
    }
  }

  for (const seedItem of egyptSeedData.foodItems) {
    const store = await storesRepository.findOne({ where: { storeName: seedItem.storeName } });

    if (!store) {
      throw new Error(`Missing seed store: ${seedItem.storeName}`);
    }

    const category = await categoriesRepository.findOne({
      where: { storeId: store.id, name: seedItem.categoryName },
    });

    if (!category) {
      throw new Error(`Missing seed category: ${seedItem.categoryName}`);
    }

    const existingItem = await itemsRepository.findOne({
      where: { storeId: store.id, name: seedItem.name },
    });

    if (!existingItem) {
      await itemsRepository.save(
        itemsRepository.create({
          storeId: store.id,
          categoryId: category.id,
          name: seedItem.name,
          description: seedItem.description,
          imageUrl: seedItem.imageUrl,
          basePrice: seedItem.basePrice,
          isActive: true,
        }),
      );
    }
  }

  for (const seedBag of egyptSeedData.surpriseBags) {
    const store = await storesRepository.findOne({ where: { storeName: seedBag.storeName } });

    if (!store) {
      throw new Error(`Missing seed store: ${seedBag.storeName}`);
    }

    const category = await categoriesRepository.findOne({
      where: { storeId: store.id, name: seedBag.categoryName },
    });

    if (!category) {
      throw new Error(`Missing seed category: ${seedBag.categoryName}`);
    }

    const item = await itemsRepository.findOne({
      where: { storeId: store.id, name: seedBag.title },
    });

    const existingBag = await bagsRepository.findOne({
      where: { storeId: store.id, title: seedBag.title },
    });

    if (!existingBag) {
      const expirationTime = new Date();
      expirationTime.setHours(expirationTime.getHours() + seedBag.expirationHoursFromNow);

      await bagsRepository.save(
        bagsRepository.create({
          storeId: store.id,
          categoryId: category.id,
          itemId: item?.id ?? null,
          title: seedBag.title,
          description: seedBag.description,
          originalPrice: seedBag.originalPrice,
          discountedPrice: seedBag.discountedPrice,
          availableQuantity: seedBag.availableQuantity,
          status: SurpriseBagStatus.ACTIVE,
          expirationTime,
        }),
      );
    }
  }

  await dataSource.destroy();
}

void seed().catch(async (error: unknown) => {
  if (dataSource.isInitialized) {
    await dataSource.destroy();
  }

  throw error;
});
