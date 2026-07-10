import { AiAssistantService } from '../src/modules/ai/ai-assistant.service';
import { StoreAnalyticsService } from '../src/modules/ai/store-analytics.service';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('AiAssistantService', () => {
  it('answers merchant questions from computed analytics without a paid AI provider', async () => {
    const analyticsService = {
      getStoreAnalytics: jest.fn().mockResolvedValue({
        storeId: 'store-1',
        totals: {
          orders: 4,
          paid: 2,
          claimed: 1,
          cancelled: 1,
          grossRevenue: '300.00',
          averageOrderValue: '100.00',
          itemsSold: 5,
        },
        topCategories: [{ category: 'bakery', orders: 3, revenue: '260.00', quantity: 4 }],
        topBags: [{ title: 'Morning bakery bag', orders: 3, revenue: '260.00', quantity: 4 }],
        insights: [{ type: 'top_category', severity: 'info', message: 'Bakery is your best category.' }],
      }),
    } as unknown as StoreAnalyticsService;
    const service = new AiAssistantService(analyticsService);

    await expect(
      service.chat(
        { id: 'merchant-1', email: 'merchant@example.com', role: UserRole.MERCHANT },
        { storeId: 'store-1', message: 'How is my store doing?' },
        'en',
      ),
    ).resolves.toEqual({
      provider: 'free_rules',
      language: 'en',
      answer: expect.stringContaining('300.00 EGP'),
      suggestions: expect.arrayContaining([expect.stringContaining('Morning bakery bag')]),
      analytics: expect.objectContaining({ storeId: 'store-1' }),
    });
  });

  it('returns Arabic assistant output when requested', async () => {
    const analyticsService = {
      getStoreAnalytics: jest.fn().mockResolvedValue({
        storeId: 'store-1',
        totals: {
          orders: 0,
          paid: 0,
          claimed: 0,
          cancelled: 0,
          grossRevenue: '0.00',
          averageOrderValue: '0.00',
          itemsSold: 0,
        },
        topCategories: [],
        topBags: [],
        insights: [],
      }),
    } as unknown as StoreAnalyticsService;
    const service = new AiAssistantService(analyticsService);

    await expect(
      service.chat(
        { id: 'merchant-1', email: 'merchant@example.com', role: UserRole.MERCHANT },
        { storeId: 'store-1', message: 'ازاي المتجر؟' },
        'ar',
      ),
    ).resolves.toMatchObject({
      provider: 'free_rules',
      language: 'ar',
      answer: expect.stringContaining('لا توجد طلبات'),
    });
  });
});
