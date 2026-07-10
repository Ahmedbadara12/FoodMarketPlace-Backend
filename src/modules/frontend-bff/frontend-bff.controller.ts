import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Language } from '../../common/decorators/language.decorator';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { DiscoveryRateLimit } from '../../common/rate-limits/rate-limit.decorators';
import { ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { DiscoverBagsQueryDto } from '../discovery/dto/discover-bags-query.dto';
import { UserRole } from '../users/entities/user.entity';
import { FrontendBffService } from './frontend-bff.service';
import { MerchantDashboardResponse } from './interfaces/merchant-dashboard-response.interface';
import { MobileHomeResponse } from './interfaces/mobile-home-response.interface';

@ApiTags('frontend')
@Controller()
export class FrontendBffController {
  constructor(private readonly frontendBffService: FrontendBffService) {}

  @Get('frontend/mobile-home')
  @DiscoveryRateLimit()
  @ApiOperation({ summary: 'Mobile home payload for Ionic: nearby stores, featured bags, and categories' })
  @ApiEnvelopeOk()
  getMobileHome(@Query() query: DiscoverBagsQueryDto): Promise<MobileHomeResponse> {
    return this.frontendBffService.getMobileHome(query);
  }

  @Get('merchant-stores/:storeId/dashboard-summary')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Merchant dashboard payload for Angular/Ionic store management screens' })
  @ApiEnvelopeOk()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  getMerchantDashboardSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Language() language: SupportedLanguage,
  ): Promise<MerchantDashboardResponse> {
    return this.frontendBffService.getMerchantDashboardSummary(user, storeId, language);
  }
}
