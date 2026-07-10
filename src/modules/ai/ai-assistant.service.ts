import { Injectable } from '@nestjs/common';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { AssistantChatDto } from './dto/assistant-chat.dto';
import { AiAssistantResponse } from './interfaces/store-analytics.interface';
import { StoreAnalyticsService } from './store-analytics.service';

@Injectable()
export class AiAssistantService {
  constructor(private readonly analyticsService: StoreAnalyticsService) {}

  async chat(
    user: AuthenticatedUser,
    dto: AssistantChatDto,
    language: SupportedLanguage = 'en',
  ): Promise<AiAssistantResponse> {
    const analytics = await this.analyticsService.getStoreAnalytics(user, dto.storeId, language);

    return {
      provider: 'free_rules',
      language,
      answer: this.buildAnswer(analytics.totals.orders, analytics.totals.grossRevenue, language),
      suggestions: this.buildSuggestions(analytics, language),
      analytics,
    };
  }

  private buildAnswer(totalOrders: number, grossRevenue: string, language: SupportedLanguage): string {
    if (language === 'ar') {
      return totalOrders === 0
        ? 'لا توجد طلبات حتى الآن. ابدأ بإضافة حقائب نشطة بسعر جذاب ومواعيد استلام واضحة.'
        : `متجرك حقق ${totalOrders} طلبات بإجمالي إيراد ${grossRevenue} جنيه.`;
    }

    return totalOrders === 0
      ? 'No orders yet. Start by adding active bags with clear pickup times and attractive discounts.'
      : `Your store has ${totalOrders} orders with ${grossRevenue} EGP gross revenue.`;
  }

  private buildSuggestions(
    analytics: Pick<AiAssistantResponse, 'analytics'>['analytics'],
    language: SupportedLanguage,
  ): string[] {
    const suggestions = analytics.insights.map((insight) => insight.message);
    const topBag = analytics.topBags[0]?.title;

    if (topBag) {
      suggestions.push(
        language === 'ar'
          ? `زد كمية ${topBag} عند توفر فائض مشابه.`
          : `Increase quantity for ${topBag} when similar surplus is available.`,
      );
    }

    if (analytics.totals.cancelled > 0) {
      suggestions.push(
        language === 'ar'
          ? 'قلل الإلغاءات بتحديث الكمية ومواعيد الاستلام مبكرا.'
          : 'Reduce cancellations by keeping quantity and pickup windows accurate.',
      );
    }

    return suggestions;
  }
}
