import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Language } from '../../common/decorators/language.decorator';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { OrderPaymentRateLimit } from '../../common/rate-limits/rate-limit.decorators';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../users/entities/user.entity';
import { ClaimOrderDto } from './dto/claim-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { ListStoreOrdersQueryDto } from './dto/list-store-orders-query.dto';
import { Order } from './entities/order.entity';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @OrderPaymentRateLimit()
  @ApiOperation({ summary: 'Consumer reserves a surprise bag and receives a pending payment' })
  @ApiEnvelopeCreated()
  @Roles(UserRole.CONSUMER)
  createOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateOrderDto,
    @Language() language: SupportedLanguage,
  ): Promise<Order> {
    return this.ordersService.createOrder(user, dto, language);
  }

  @Get('mine')
  @ApiOperation({ summary: 'List authenticated consumer orders' })
  @ApiEnvelopeOk()
  @Roles(UserRole.CONSUMER)
  listMyOrders(@CurrentUser() user: AuthenticatedUser): Promise<Order[]> {
    return this.ordersService.listMyOrders(user);
  }

  @Get('stores/:storeId')
  @ApiOperation({ summary: 'Merchant queue of orders for one store' })
  @ApiEnvelopeOk()
  @Roles(UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  listStoreOrders(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Query() query: ListStoreOrdersQueryDto,
    @Language() language: SupportedLanguage,
  ): Promise<Order[]> {
    return this.ordersService.listStoreOrders(user, storeId, query, language);
  }

  @Patch(':orderId/claim')
  @ApiOperation({ summary: 'Merchant claims a paid order using the QR secret' })
  @ApiEnvelopeOk()
  @Roles(UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  claimOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('orderId') orderId: string,
    @Body() dto: ClaimOrderDto,
    @Language() language: SupportedLanguage,
  ): Promise<Order> {
    return this.ordersService.claimOrder(user, orderId, dto, language);
  }

  @Patch(':orderId/cancel')
  @ApiOperation({ summary: 'Merchant cancels a pending or paid store order' })
  @ApiEnvelopeOk()
  @Roles(UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  cancelStoreOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('orderId') orderId: string,
    @Language() language: SupportedLanguage,
  ): Promise<Order> {
    return this.ordersService.cancelStoreOrder(user, orderId, language);
  }
}
