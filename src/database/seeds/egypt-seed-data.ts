import { UserRole } from '../../modules/users/entities/user.entity';

export const egyptSeedData = {
  users: [
    {
      name: 'Super Admin Egypt',
      email: 'superadmin@foodrescue.eg',
      password: 'SuperAdminPass123!',
      role: UserRole.SUPERADMIN,
      phoneNumber: '+201000000000',
    },
    {
      name: 'Admin Egypt',
      email: 'admin@foodrescue.eg',
      password: 'AdminPass123!',
      role: UserRole.ADMIN,
      phoneNumber: '+201000000001',
    },
    {
      name: 'Zamalek Bakery Owner',
      email: 'merchant@foodrescue.eg',
      password: 'MerchantPass123!',
      role: UserRole.MERCHANT,
      phoneNumber: '+201000000002',
    },
    {
      name: 'Cairo Consumer',
      email: 'consumer@foodrescue.eg',
      password: 'ConsumerPass123!',
      role: UserRole.CONSUMER,
      phoneNumber: '+201000000003',
    },
  ],
  stores: [
    {
      ownerEmail: 'merchant@foodrescue.eg',
      city: 'Cairo',
      storeName: 'Zamalek Bakery',
      logoUrl: null,
      latitude: 30.0647,
      longitude: 31.2197,
      address: '26 July Street, Zamalek, Cairo',
      isVerified: true,
      pickupStart: '18:00',
      pickupEnd: '21:00',
    },
    {
      ownerEmail: 'merchant@foodrescue.eg',
      city: 'Giza',
      storeName: 'Dokki Meals',
      logoUrl: null,
      latitude: 30.0384,
      longitude: 31.2123,
      address: 'Tahrir Street, Dokki, Giza',
      isVerified: true,
      pickupStart: '17:30',
      pickupEnd: '20:30',
    },
  ],
  categories: [
    {
      storeName: 'Zamalek Bakery',
      name: 'Bakery & Pastries',
    },
    {
      storeName: 'Zamalek Bakery',
      name: 'Desserts & Drinks',
    },
    {
      storeName: 'Dokki Meals',
      name: 'Ready Meals',
    },
    {
      storeName: 'Dokki Meals',
      name: 'Fresh Produce & Salads',
    },
    {
      storeName: 'Dokki Meals',
      name: 'Groceries & Dairy',
    },
  ],
  surpriseBags: [
    {
      storeName: 'Zamalek Bakery',
      title: 'Evening bakery box',
      description: 'Mixed pastries, baladi bread, and sweet bakes from today.',
      categoryName: 'Bakery & Pastries',
      originalPrice: '180.00',
      discountedPrice: '75.00',
      availableQuantity: 6,
      expirationHoursFromNow: 10,
    },
    {
      storeName: 'Dokki Meals',
      title: 'Lunch rescue meal',
      description: 'Fresh cooked meal box with rice, vegetables, and protein.',
      categoryName: 'Ready Meals',
      originalPrice: '220.00',
      discountedPrice: '95.00',
      availableQuantity: 5,
      expirationHoursFromNow: 8,
    },
    {
      storeName: 'Dokki Meals',
      title: 'Vegetarian dinner box',
      description: 'Vegetarian Egyptian comfort food packed for pickup.',
      categoryName: 'Ready Meals',
      originalPrice: '160.00',
      discountedPrice: '70.00',
      availableQuantity: 4,
      expirationHoursFromNow: 9,
    },
  ],
} as const;
