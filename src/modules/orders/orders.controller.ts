import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Language } from '../../common/decorators/language.decorator';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../users/entities/user.entity';
import { ClaimOrderDto } from './dto/claim-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order } from './entities/order.entity';
import { OrdersService } from './orders.service';

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @Roles(UserRole.CONSUMER)
  createOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateOrderDto,
    @Language() language: SupportedLanguage,
  ): Promise<Order> {
    return this.ordersService.createOrder(user, dto, language);
  }

  @Get('mine')
  @Roles(UserRole.CONSUMER)
  listMyOrders(@CurrentUser() user: AuthenticatedUser): Promise<Order[]> {
    return this.ordersService.listMyOrders(user);
  }

  @Patch(':orderId/claim')
  @Roles(UserRole.MERCHANT, UserRole.ADMIN)
  claimOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('orderId') orderId: string,
    @Body() dto: ClaimOrderDto,
    @Language() language: SupportedLanguage,
  ): Promise<Order> {
    return this.ordersService.claimOrder(user, orderId, dto, language);
  }
}
