import { OpenAPIObject } from '@nestjs/swagger';

type HttpMethod = 'get' | 'post' | 'patch' | 'put' | 'delete';
type JsonSchema = Record<string, unknown>;

const timestamp = '2026-07-10T15:00:00.000Z';

function envelope(path: string, data: unknown, language: 'en' | 'ar' = 'en'): Record<string, unknown> {
  return {
    success: true,
    data,
    meta: {
      path,
      language,
      requestId: 'req_01J0Z4YQ9W8D7V6H5C4B3A2N1M',
      timestamp,
    },
  };
}

function schemaFromExample(value: unknown): JsonSchema {
  if (value === null) {
    return { nullable: true };
  }

  if (Array.isArray(value)) {
    return {
      type: 'array',
      items: value.length > 0 ? schemaFromExample(value[0]) : {},
    };
  }

  if (typeof value === 'object') {
    const properties = Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, schemaFromExample(item)]),
    );

    return {
      type: 'object',
      required: Object.keys(properties),
      properties,
    };
  }

  if (typeof value === 'number') {
    return { type: 'number', example: value };
  }

  if (typeof value === 'boolean') {
    return { type: 'boolean', example: value };
  }

  return {
    type: 'string',
    example: value,
    ...(looksLikeDateTime(value) ? { format: 'date-time' } : {}),
  };
}

function looksLikeDateTime(value: unknown): boolean {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value);
}

function dataFromEnvelope(example: unknown): unknown {
  if (typeof example !== 'object' || example === null || !('data' in example)) {
    return undefined;
  }

  return (example as { data: unknown }).data;
}

const user = {
  id: '0ef7f8b5-87ad-48df-a09f-0710f2df0eaa',
  name: 'Mona Hassan',
  email: 'mona@example.com',
  role: 'consumer',
  phoneNumber: '+201001234567',
  isActive: true,
  deletedAt: null,
  permissions: ['reviews:create'],
  storeStaffRoles: [],
  createdAt: '2026-07-10T10:00:00.000Z',
  updatedAt: '2026-07-10T10:30:00.000Z',
};

const merchantUser = {
  id: '6c6e0ed7-0f9c-4f4b-8e56-3c3c96f90111',
  name: 'Zamalek Bakery Owner',
  email: 'merchant@foodrescue.eg',
  role: 'merchant',
  phoneNumber: '+201009876543',
};

const store = {
  id: 'f58b1bb8-fdc3-4a47-b816-0a66bb933777',
  userId: merchantUser.id,
  storeName: 'Zamalek Bakery',
  logoUrl: '/uploads/zamalek-bakery-logo.webp',
  latitude: 30.0444,
  longitude: 31.2357,
  address: '26 July Corridor, Zamalek, Cairo',
  isVerified: true,
  pickupStart: '18:00',
  pickupEnd: '21:00',
  createdAt: '2026-07-10T09:00:00.000Z',
};

const merchantApplication = {
  id: '65f0833e-d8c1-4475-9d9f-1fbdbb9b0010',
  userId: user.id,
  storeName: 'Downtown Bakery',
  logoUrl: 'https://cdn.example.com/stores/downtown-bakery.png',
  latitude: 30.0444,
  longitude: 31.2357,
  address: 'Tahrir Square, Cairo',
  pickupStart: '18:00',
  pickupEnd: '21:00',
  message: 'We have fresh bread surplus every evening.',
  status: 'pending',
  reviewedById: null,
  reviewedAt: null,
  adminNote: null,
  storeId: null,
  createdAt: timestamp,
  updatedAt: timestamp,
};

const storeStaff = {
  id: 'd1dbd7e4-f9c9-412a-b901-b6474ce30010',
  storeId: store.id,
  userId: 'b6ae8517-821e-476c-8af6-c35d06440010',
  role: 'manager',
  isActive: true,
  user: {
    id: 'b6ae8517-821e-476c-8af6-c35d06440010',
    name: 'Store Cashier',
    email: 'cashier@zamalekbakery.eg',
    role: 'merchant',
  },
  createdAt: '2026-07-10T09:45:00.000Z',
  updatedAt: '2026-07-10T09:45:00.000Z',
};

const category = {
  id: '6f13c4e8-8d2b-4ac4-80cc-c6f73fddf4b8',
  storeId: store.id,
  name: 'Bakery & Pastries',
  createdAt: '2026-07-10T09:30:00.000Z',
};

const item = {
  id: '9fe8e803-e116-48b2-a66f-6e1f199fa111',
  storeId: store.id,
  categoryId: category.id,
  name: 'Croissant box',
  description: 'Fresh croissants and danish pastries from today.',
  imageUrl: '/uploads/croissant-box.webp',
  basePrice: '120.00',
  isActive: true,
  category,
  createdAt: '2026-07-10T10:00:00.000Z',
  updatedAt: '2026-07-10T10:00:00.000Z',
};

const bag = {
  id: 'bfd0f42f-c8c4-43b7-8e9e-1c22085f9a10',
  storeId: store.id,
  title: 'Evening bakery box',
  description: 'A mixed box of fresh pastries and bread from today.',
  imageUrl: '/uploads/evening-bakery-box.webp',
  categoryId: category.id,
  category,
  itemId: item.id,
  item,
  originalPrice: '180.00',
  discountedPrice: '75.00',
  availableQuantity: 4,
  status: 'active',
  createdAt: '2026-07-10T11:00:00.000Z',
  expirationTime: '2026-07-10T21:00:00.000Z',
};

const order = {
  id: '7ac2b151-9917-4a91-9e77-744d7a95f010',
  consumerId: user.id,
  bagId: bag.id,
  storeId: store.id,
  quantity: 2,
  totalAmount: '150.00',
  status: 'pending',
  qrCodeSecret: '49f35cf4-7d5b-42e4-8731-74fb88c88d9a',
  expiresAt: '2026-07-10T15:15:00.000Z',
  createdAt: '2026-07-10T15:00:00.000Z',
};

const payment = {
  id: '4e7ac656-540e-47df-b8c4-56456a016001',
  orderId: order.id,
  consumerId: user.id,
  provider: 'paymob',
  status: 'pending',
  amount: '150.00',
  currency: 'EGP',
  providerReference: null,
  metadata: null,
  createdAt: '2026-07-10T15:00:00.000Z',
  updatedAt: '2026-07-10T15:00:00.000Z',
};

const cart = {
  id: 'cd96e340-80f1-4f65-a57f-c5f4c05ad010',
  consumerId: user.id,
  storeId: store.id,
  status: 'active',
  items: [
    {
      id: '0bb4bd4d-2c79-4e13-8780-b236c20ea010',
      bagId: bag.id,
      quantity: 2,
      unitPriceSnapshot: '75.00',
      bag,
    },
  ],
};

const analytics = {
  storeId: store.id,
  totals: {
    orders: 14,
    paid: 6,
    claimed: 7,
    cancelled: 1,
    grossRevenue: '1850.00',
    averageOrderValue: '142.31',
    itemsSold: 26,
  },
  topCategories: [{ category: 'Bakery & Pastries', orders: 10, revenue: '1450.00', quantity: 20 }],
  topBags: [{ title: 'Evening bakery box', orders: 8, revenue: '1200.00', quantity: 16 }],
  insights: [
    {
      type: 'top_category',
      severity: 'info',
      message: 'Bakery & Pastries is your strongest category.',
    },
  ],
};

const paginatedUsers = {
  items: [user, merchantUser],
  pagination: {
    page: 1,
    limit: 20,
    totalItems: 2,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  },
};

const paginatedStores = {
  items: [{ ...store, user: merchantUser }],
  pagination: {
    page: 1,
    limit: 20,
    totalItems: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  },
};

const auditLog = {
  id: 'a3f5428f-442c-4d50-9464-ecf4de7d7010',
  actorUserId: '6c6e0ed7-0f9c-4f4b-8e56-3c3c96f90111',
  action: 'store.verified',
  resourceType: 'store',
  resourceId: store.id,
  metadata: { isVerified: true },
  ipAddress: '127.0.0.1',
  userAgent: 'Mozilla/5.0',
  createdAt: timestamp,
};

const rbacPermission = {
  id: '2b5f7aa2-f450-44e4-a224-2f4d9b820010',
  key: 'stores:manage',
  description: 'Create, update, verify, and delete merchant stores.',
  isSystem: true,
  createdAt: timestamp,
};

const rbacRole = {
  id: 'e348a2b8-8658-4d2f-8fd2-d8ad9c820010',
  key: 'store_manager',
  name: 'Store Manager',
  description: 'Can manage assigned stores and operational orders.',
  isSystem: false,
  permissions: [rbacPermission],
  createdAt: timestamp,
  updatedAt: timestamp,
};

const responseExamples: Record<string, Record<string, unknown>> = {
  'GET /health': envelope('/health', {
    status: 'ok',
    uptime: 120.53,
    timestamp,
  }),
  'GET /health/ready': envelope('/health/ready', {
    status: 'ready',
    database: 'ok',
    timestamp,
  }),
  'POST /uploads/images': envelope('/uploads/images', {
    filename: 'b0c1f250-10df-4471-b6f6-1ccaf8a6e111.webp',
    originalName: 'bag-photo.webp',
    mimeType: 'image/webp',
    size: 245760,
    url: '/uploads/b0c1f250-10df-4471-b6f6-1ccaf8a6e111.webp',
  }),
  'GET /admin/audit-logs': envelope('/admin/audit-logs', {
    items: [auditLog],
    pagination: {
      page: 1,
      limit: 20,
      totalItems: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  }),
  'GET /merchant-stores/{storeId}/analytics': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/analytics', analytics),
  'POST /assistant/chat': envelope('/assistant/chat', {
    provider: 'free_rules',
    language: 'en',
    answer: 'Your store has 14 orders with 1850.00 EGP gross revenue.',
    suggestions: ['Increase quantity for Evening bakery box when similar surplus is available.'],
    analytics,
  }),
  'POST /auth/register': envelope('/auth/register', {
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.example',
    user,
  }),
  'POST /auth/login': envelope('/auth/login', {
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.example',
    user,
  }),
  'GET /auth/me': envelope('/auth/me', user),
  'POST /auth/refresh': envelope('/auth/refresh', {
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.rotated',
    user,
  }),
  'POST /auth/logout': envelope('/auth/logout', { success: true }),
  'POST /auth/logout-all': envelope('/auth/logout-all', { success: true }),
  'POST /auth/change-password': envelope('/auth/change-password', { success: true }),
  'POST /auth/forgot-password': envelope('/auth/forgot-password', { success: true }),
  'POST /auth/reset-password': envelope('/auth/reset-password', { success: true }),
  'GET /cart': envelope('/cart', cart),
  'POST /cart/items': envelope('/cart/items', cart),
  'PATCH /cart/items/{itemId}': envelope('/cart/items/0bb4bd4d-2c79-4e13-8780-b236c20ea010', {
    ...cart,
    items: [{ ...cart.items[0], quantity: 3 }],
  }),
  'DELETE /cart/items/{itemId}': envelope('/cart/items/0bb4bd4d-2c79-4e13-8780-b236c20ea010', { ...cart, items: [] }),
  'DELETE /cart': envelope('/cart', { ...cart, items: [] }),
  'POST /cart/checkout': envelope('/cart/checkout', {
    orders: [order],
    payments: [payment],
    cart: { ...cart, items: [] },
  }),
  'POST /merchant-applications': envelope('/merchant-applications', merchantApplication),
  'GET /merchant-applications/mine': envelope('/merchant-applications/mine', [merchantApplication]),
  'GET /admin/merchant-applications': envelope('/admin/merchant-applications', {
    items: [merchantApplication],
    pagination: {
      page: 1,
      limit: 20,
      totalItems: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  }),
  'PATCH /admin/merchant-applications/{applicationId}/approve': envelope('/admin/merchant-applications/65f0833e-d8c1-4475-9d9f-1fbdbb9b0010/approve', {
    ...merchantApplication,
    status: 'approved',
    reviewedById: '8b0d4c5d-b878-4867-83f8-5801c91c0010',
    reviewedAt: timestamp,
    storeId: store.id,
    store: { ...store, isVerified: false },
  }),
  'PATCH /admin/merchant-applications/{applicationId}/reject': envelope('/admin/merchant-applications/65f0833e-d8c1-4475-9d9f-1fbdbb9b0010/reject', {
    ...merchantApplication,
    status: 'rejected',
    reviewedById: '8b0d4c5d-b878-4867-83f8-5801c91c0010',
    reviewedAt: timestamp,
    adminNote: 'Please provide a clearer pickup address.',
  }),
  'POST /merchant-stores': envelope('/merchant-stores', { ...store, isVerified: false }),
  'GET /merchant-stores/mine': envelope('/merchant-stores/mine', [store]),
  'GET /merchant-stores/{storeId}': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777', store),
  'POST /merchant-stores/{storeId}/staff': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/staff', storeStaff),
  'GET /merchant-stores/{storeId}/staff': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/staff', [storeStaff]),
  'PATCH /merchant-stores/{storeId}/staff/{staffId}': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/staff/d1dbd7e4-f9c9-412a-b901-b6474ce30010', {
    ...storeStaff,
    role: 'cashier',
  }),
  'DELETE /merchant-stores/{storeId}/staff/{staffId}': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/staff/d1dbd7e4-f9c9-412a-b901-b6474ce30010', {
    success: true,
  }),
  'POST /merchant-stores/{storeId}/categories': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/categories', category),
  'GET /merchant-stores/{storeId}/categories': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/categories', [category]),
  'PATCH /merchant-stores/{storeId}/categories/{categoryId}': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/categories/6f13c4e8-8d2b-4ac4-80cc-c6f73fddf4b8', {
    ...category,
    name: 'Desserts & Drinks',
  }),
  'DELETE /merchant-stores/{storeId}/categories/{categoryId}': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/categories/6f13c4e8-8d2b-4ac4-80cc-c6f73fddf4b8', {
    success: true,
  }),
  'POST /merchant-stores/{storeId}/items': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/items', item),
  'GET /merchant-stores/{storeId}/items': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/items', [item]),
  'GET /merchant-stores/{storeId}/items/{itemId}': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/items/9fe8e803-e116-48b2-a66f-6e1f199fa111', item),
  'PATCH /merchant-stores/{storeId}/items/{itemId}': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/items/9fe8e803-e116-48b2-a66f-6e1f199fa111', {
    ...item,
    name: 'Updated croissant box',
  }),
  'DELETE /merchant-stores/{storeId}/items/{itemId}': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/items/9fe8e803-e116-48b2-a66f-6e1f199fa111', {
    success: true,
  }),
  'PATCH /merchant-stores/{storeId}': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777', {
    ...store,
    storeName: 'Zamalek Bakery Updated',
  }),
  'DELETE /merchant-stores/{storeId}': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777', null),
  'POST /merchant-stores/{storeId}/surprise-bags': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/surprise-bags', bag),
  'GET /merchant-stores/{storeId}/surprise-bags': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/surprise-bags', [bag]),
  'GET /discovery/bags': envelope('/discovery/bags', [
    {
      ...bag,
      store,
      distanceKm: 1.8,
    },
  ]),
  'GET /discovery/nearby-bags': envelope('/discovery/nearby-bags', [
    {
      ...bag,
      store,
      distanceKm: 1.8,
    },
  ]),
  'POST /orders': envelope('/orders', order),
  'GET /orders/mine': envelope('/orders/mine', [{ ...order, bag, store }]),
  'GET /orders/stores/{storeId}': envelope('/orders/stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777', [
    {
      ...order,
      status: 'paid',
      bag,
      consumer: user,
      payment: { ...payment, status: 'paid' },
    },
  ]),
  'PATCH /orders/{orderId}/claim': envelope('/orders/7ac2b151-9917-4a91-9e77-744d7a95f010/claim', {
    ...order,
    status: 'claimed',
  }),
  'PATCH /orders/{orderId}/cancel': envelope('/orders/7ac2b151-9917-4a91-9e77-744d7a95f010/cancel', {
    ...order,
    status: 'cancelled',
    payment: { ...payment, status: 'refunded' },
  }),
  'POST /payments': envelope('/payments', payment),
  'GET /payments/mine': envelope('/payments/mine', [payment]),
  'PATCH /payments/{paymentId}/confirm': envelope('/payments/4e7ac656-540e-47df-b8c4-56456a016001/confirm', {
    ...payment,
    status: 'paid',
    providerReference: 'PAYMOB-184950',
  }),
  'POST /payments/{paymentId}/paymob/session': envelope('/payments/4e7ac656-540e-47df-b8c4-56456a016001/paymob/session', {
    provider: 'paymob',
    paymentId: payment.id,
    checkoutUrl: 'https://accept.paymob.com/api/acceptance/iframes/123?payment_token=token',
  }),
  'POST /payments/webhooks/paymob': envelope('/payments/webhooks/paymob', { success: true }),
  'POST /orders/{orderId}/review': envelope('/orders/7ac2b151-9917-4a91-9e77-744d7a95f010/review', {
    id: '56f89185-fcf6-40d8-86cb-7813894fd010',
    orderId: order.id,
    consumerId: user.id,
    rating: 5,
    comment: 'Fresh pastries and smooth pickup.',
    createdAt: timestamp,
  }),
  'GET /merchant-stores/{storeId}/reviews': envelope('/merchant-stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/reviews', [
    {
      id: '56f89185-fcf6-40d8-86cb-7813894fd010',
      rating: 5,
      comment: 'Fresh pastries and smooth pickup.',
      consumer: { id: user.id, name: user.name },
      createdAt: timestamp,
    },
  ]),
  'GET /admin/users': envelope('/admin/users', paginatedUsers),
  'POST /admin/users': envelope('/admin/users', {
    ...user,
    role: 'admin',
    email: 'operations.admin@foodrescue.eg',
  }),
  'GET /admin/users/{userId}': envelope('/admin/users/0ef7f8b5-87ad-48df-a09f-0710f2df0eaa', user),
  'PATCH /admin/users/{userId}': envelope('/admin/users/0ef7f8b5-87ad-48df-a09f-0710f2df0eaa', {
    ...user,
    role: 'merchant',
  }),
  'DELETE /admin/users/{userId}': envelope('/admin/users/0ef7f8b5-87ad-48df-a09f-0710f2df0eaa', {
    success: true,
  }),
  'POST /admin/roles': envelope('/admin/roles', rbacRole),
  'GET /admin/roles': envelope('/admin/roles', [rbacRole]),
  'GET /admin/roles/{roleId}': envelope('/admin/roles/e348a2b8-8658-4d2f-8fd2-d8ad9c820010', rbacRole),
  'PATCH /admin/roles/{roleId}': envelope('/admin/roles/e348a2b8-8658-4d2f-8fd2-d8ad9c820010', {
    ...rbacRole,
    name: 'Senior Store Manager',
  }),
  'DELETE /admin/roles/{roleId}': envelope('/admin/roles/e348a2b8-8658-4d2f-8fd2-d8ad9c820010', {
    success: true,
  }),
  'PUT /admin/roles/{roleId}/permissions': envelope('/admin/roles/e348a2b8-8658-4d2f-8fd2-d8ad9c820010/permissions', {
    success: true,
  }),
  'POST /admin/permissions': envelope('/admin/permissions', {
    ...rbacPermission,
    key: 'analytics:read',
    description: 'Read store analytics dashboards.',
    isSystem: false,
  }),
  'GET /admin/permissions': envelope('/admin/permissions', [rbacPermission]),
  'PATCH /admin/permissions/{permissionId}': envelope('/admin/permissions/2b5f7aa2-f450-44e4-a224-2f4d9b820010', {
    ...rbacPermission,
    description: 'Manage merchant store records and verification.',
  }),
  'DELETE /admin/permissions/{permissionId}': envelope('/admin/permissions/2b5f7aa2-f450-44e4-a224-2f4d9b820010', {
    success: true,
  }),
  'PUT /admin/users/{userId}/roles': envelope('/admin/users/0ef7f8b5-87ad-48df-a09f-0710f2df0eaa/roles', {
    success: true,
  }),
  'GET /admin/dashboard': envelope('/admin/dashboard', {
    users: { total: 128 },
    stores: { total: 32, pendingVerification: 4 },
    surpriseBags: { total: 240, active: 67 },
    orders: { total: 512, paid: 390, grossRevenue: '58450.00' },
  }),
  'GET /admin/stores': envelope('/admin/stores', paginatedStores),
  'PATCH /admin/stores/{storeId}': envelope('/admin/stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777', {
    ...store,
    isVerified: false,
  }),
  'PATCH /admin/stores/{storeId}/verify': envelope('/admin/stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777/verify', {
    ...store,
    isVerified: true,
  }),
  'DELETE /admin/stores/{storeId}': envelope('/admin/stores/f58b1bb8-fdc3-4a47-b816-0a66bb933777', null),
};

export function applySwaggerResponseExamples(document: OpenAPIObject): OpenAPIObject {
  for (const [path, pathItem] of Object.entries(document.paths)) {
    for (const method of ['get', 'post', 'patch', 'put', 'delete'] as HttpMethod[]) {
      const operation = pathItem?.[method];

      if (!operation?.responses) {
        continue;
      }

      for (const response of Object.values(operation.responses)) {
        if (!response || !('content' in response)) {
          continue;
        }

        const jsonContent = response.content?.['application/json'];
        if (!jsonContent) {
          continue;
        }

        const required = jsonContent?.schema && 'required' in jsonContent.schema
          ? jsonContent.schema.required
          : undefined;
        const isEnvelope = Array.isArray(required) && required.includes('success') && required.includes('data');

        if (!isEnvelope) {
          continue;
        }

        const example = responseExamples[`${method.toUpperCase()} ${path}`] ?? envelope(path, {
          message: 'Example response',
        });
        jsonContent.example ??= example;

        const schema = jsonContent.schema;

        if (schema && 'properties' in schema && schema.properties && typeof schema.properties === 'object') {
          const dataExample = dataFromEnvelope(example);
          (schema.properties as Record<string, unknown>).data = schemaFromExample(dataExample);
        }
      }
    }
  }

  return document;
}
