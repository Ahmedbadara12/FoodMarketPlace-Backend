import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Language } from '../../common/decorators/language.decorator';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../users/entities/user.entity';
import { AiAssistantService } from './ai-assistant.service';
import { AssistantChatDto } from './dto/assistant-chat.dto';
import { AiAssistantResponse, StoreAnalyticsResponse } from './interfaces/store-analytics.interface';
import { StoreAnalyticsService } from './store-analytics.service';

@ApiTags('ai assistant')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.MERCHANT, UserRole.ADMIN)
export class AiController {
  constructor(
    private readonly assistantService: AiAssistantService,
    private readonly analyticsService: StoreAnalyticsService,
  ) {}

  @Get('merchant-stores/:storeId/analytics')
  @ApiOperation({ summary: 'Free rules-based analytics for a merchant store dashboard' })
  @ApiEnvelopeOk()
  getStoreAnalytics(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Language() language: SupportedLanguage,
  ): Promise<StoreAnalyticsResponse> {
    return this.analyticsService.getStoreAnalytics(user, storeId, language);
  }

  @Post('assistant/chat')
  @ApiOperation({ summary: 'Free rules-based assistant using store analytics, with Arabic and English support' })
  @ApiEnvelopeOk()
  chat(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AssistantChatDto,
    @Language() language: SupportedLanguage,
  ): Promise<AiAssistantResponse> {
    return this.assistantService.chat(user, dto, language);
  }
}
