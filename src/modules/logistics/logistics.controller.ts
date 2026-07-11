import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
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
import { UpdateOrderLogisticsDto } from './dto/update-order-logistics.dto';
import { OrderTrackingResponse } from './interfaces/order-tracking-response.interface';
import { LogisticsService } from './logistics.service';

@ApiTags('logistics')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class LogisticsController {
  constructor(private readonly logisticsService: LogisticsService) {}

  @Get('consumer/orders/:orderId/tracking')
  @Roles(UserRole.CONSUMER)
  @ApiOperation({ summary: 'Consumer order real-time tracking' })
  @ApiEnvelopeOk()
  getConsumerTracking(
    @CurrentUser() user: AuthenticatedUser,
    @Param('orderId') orderId: string,
  ): Promise<OrderTrackingResponse> {
    return this.logisticsService.getOrderTrackingForConsumer(user, orderId);
  }

  @Get('merchant/stores/:storeId/orders/:orderId/tracking')
  @Roles(UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Merchant order tracking detail' })
  @ApiEnvelopeOk()
  getStoreTracking(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Param('orderId') orderId: string,
    @Language() language: SupportedLanguage,
  ): Promise<OrderTrackingResponse> {
    return this.logisticsService.getOrderTrackingForStore(user, storeId, orderId, language);
  }

  @Get('merchant/stores/:storeId/live-queue')
  @Roles(UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Merchant live queue with logistics state' })
  @ApiEnvelopeOk()
  getLiveQueue(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Language() language: SupportedLanguage,
  ): Promise<OrderTrackingResponse[]> {
    return this.logisticsService.listStoreLiveQueue(user, storeId, language);
  }

  @Patch('merchant/stores/:storeId/orders/:orderId/tracking')
  @Roles(UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Merchant update order logistics and pickup readiness' })
  @ApiEnvelopeOk()
  updateTracking(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Param('orderId') orderId: string,
    @Body() dto: UpdateOrderLogisticsDto,
    @Language() language: SupportedLanguage,
  ): Promise<OrderTrackingResponse> {
    return this.logisticsService.updateOrderTracking(user, storeId, orderId, dto, language);
  }
}
