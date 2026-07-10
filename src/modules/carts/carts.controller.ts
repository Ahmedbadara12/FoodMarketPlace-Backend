import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Language } from '../../common/decorators/language.decorator';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../users/entities/user.entity';
import { CartsService } from './carts.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { Cart } from './entities/cart.entity';
import { CartCheckoutResult } from './interfaces/cart-checkout-result.interface';

@ApiTags('cart')
@ApiBearerAuth()
@Controller('cart')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CONSUMER)
export class CartsController {
  constructor(private readonly cartsService: CartsService) {}

  @Get()
  @ApiOperation({ summary: 'Get or create the authenticated consumer cart' })
  getCart(@CurrentUser() user: AuthenticatedUser): Promise<Cart> {
    return this.cartsService.getCart(user);
  }

  @Post('items')
  @ApiOperation({ summary: 'Add a surprise bag to the single-store cart' })
  addItem(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AddCartItemDto,
    @Language() language: SupportedLanguage,
  ): Promise<Cart> {
    return this.cartsService.addItem(user, dto, language);
  }

  @Patch('items/:itemId')
  @ApiOperation({ summary: 'Update cart item quantity' })
  updateItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateCartItemDto,
    @Language() language: SupportedLanguage,
  ): Promise<Cart> {
    return this.cartsService.updateItem(user, itemId, dto, language);
  }

  @Delete('items/:itemId')
  @ApiOperation({ summary: 'Remove a cart item' })
  removeItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('itemId') itemId: string,
    @Language() language: SupportedLanguage,
  ): Promise<Cart> {
    return this.cartsService.removeItem(user, itemId, language);
  }

  @Delete()
  @ApiOperation({ summary: 'Clear the authenticated consumer cart' })
  clearCart(@CurrentUser() user: AuthenticatedUser): Promise<Cart> {
    return this.cartsService.clearCart(user);
  }

  @Post('checkout')
  @ApiOperation({ summary: 'Checkout cart into pending orders and payments' })
  checkout(
    @CurrentUser() user: AuthenticatedUser,
    @Language() language: SupportedLanguage,
  ): Promise<CartCheckoutResult> {
    return this.cartsService.checkout(user, language);
  }
}
