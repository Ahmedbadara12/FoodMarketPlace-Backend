import { egyptSeedData } from '../src/database/seeds/egypt-seed-data';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('egyptSeedData', () => {
  it('includes superadmin, admin, merchant, and consumer accounts for frontend development', () => {
    expect(egyptSeedData.users.map((user) => user.role)).toEqual(
      expect.arrayContaining([UserRole.SUPERADMIN, UserRole.ADMIN, UserRole.MERCHANT, UserRole.CONSUMER]),
    );
  });

  it('includes a stable superadmin login for protected admin workflows', () => {
    expect(egyptSeedData.users).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          email: 'superadmin@foodrescue.eg',
          password: expect.any(String),
          role: UserRole.SUPERADMIN,
        }),
      ]),
    );
  });

  it('includes verified Cairo and Giza stores with sample surprise bags', () => {
    expect(egyptSeedData.stores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ city: 'Cairo', isVerified: true }),
        expect.objectContaining({ city: 'Giza', isVerified: true }),
      ]),
    );
    expect(egyptSeedData.surpriseBags.length).toBeGreaterThanOrEqual(3);
  });

  it('includes recommended merchant categories for Egypt launch stores', () => {
    expect(egyptSeedData.categories.map((category) => category.name)).toEqual(
      expect.arrayContaining([
        'Bakery & Pastries',
        'Ready Meals',
        'Fresh Produce & Salads',
        'Groceries & Dairy',
        'Desserts & Drinks',
      ]),
    );
  });

  it('includes categorized merchant catalog items for demo dashboards', () => {
    expect(egyptSeedData.foodItems).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          storeName: 'Zamalek Bakery',
          categoryName: 'Bakery & Pastries',
          name: 'Evening bakery box',
        }),
        expect.objectContaining({
          storeName: 'Dokki Meals',
          categoryName: 'Ready Meals',
          name: 'Lunch rescue meal',
        }),
      ]),
    );
  });
});
