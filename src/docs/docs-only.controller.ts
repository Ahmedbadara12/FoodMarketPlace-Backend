import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LoginDto } from '../modules/auth/dto/login.dto';
import { RegisterDto } from '../modules/auth/dto/register.dto';
import { ForgotPasswordDto } from '../modules/auth/dto/forgot-password.dto';
import { ResetPasswordDto } from '../modules/auth/dto/reset-password.dto';
import { AddCartItemDto } from '../modules/carts/dto/add-cart-item.dto';
import { UpdateCartItemDto } from '../modules/carts/dto/update-cart-item.dto';
import { UpdateUserDto } from '../modules/users/dto/update-user.dto';
import { DiscoverBagsQueryDto } from '../modules/discovery/dto/discover-bags-query.dto';
import { CreateMerchantStoreDto } from '../modules/merchant-stores/dto/create-merchant-store.dto';
import { UpdateMerchantStoreDto } from '../modules/merchant-stores/dto/update-merchant-store.dto';
import { ClaimOrderDto } from '../modules/orders/dto/claim-order.dto';
import { CreateOrderDto } from '../modules/orders/dto/create-order.dto';
import { ConfirmPaymentDto } from '../modules/payments/dto/confirm-payment.dto';
import { CreatePaymentDto } from '../modules/payments/dto/create-payment.dto';
import { CreateReviewDto } from '../modules/reviews/dto/create-review.dto';
import { CreateSurpriseBagDto } from '../modules/surprise-bags/dto/create-surprise-bag.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthDocsController {
  @Post('register')
  @ApiOperation({ summary: 'Register a consumer, merchant, or admin user' })
  register(@Body() _dto: RegisterDto): void {}

  @Post('login')
  @ApiOperation({ summary: 'Login and receive a JWT access token' })
  login(@Body() _dto: LoginDto): void {}

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Return the authenticated user profile for frontend routing' })
  me(): void {}

  @Post('refresh')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Rotate refresh cookie and return a new access token' })
  refresh(): void {}

  @Post('logout')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Clear refresh token cookie and revoke stored refresh token' })
  logout(): void {}

  @Post('forgot-password')
  @ApiOperation({ summary: 'Request a password reset notification without revealing account existence' })
  forgotPassword(@Body() _dto: ForgotPasswordDto): void {}

  @Post('reset-password')
  @ApiOperation({ summary: 'Reset password using a secure single-use reset token' })
  resetPassword(@Body() _dto: ResetPasswordDto): void {}
}

@ApiTags('cart')
@ApiBearerAuth()
@Controller('cart')
export class CartsDocsController {
  @Get()
  @ApiOperation({ summary: 'Get or create the authenticated consumer cart' })
  getCart(): void {}

  @Post('items')
  @ApiOperation({ summary: 'Add a surprise bag to the single-store cart' })
  addItem(@Body() _dto: AddCartItemDto): void {}

  @Patch('items/:itemId')
  @ApiOperation({ summary: 'Update cart item quantity' })
  updateItem(@Param('itemId') _itemId: string, @Body() _dto: UpdateCartItemDto): void {}

  @Delete('items/:itemId')
  @ApiOperation({ summary: 'Remove a cart item' })
  removeItem(@Param('itemId') _itemId: string): void {}

  @Delete()
  @ApiOperation({ summary: 'Clear the authenticated consumer cart' })
  clearCart(): void {}

  @Post('checkout')
  @ApiOperation({ summary: 'Checkout cart into pending orders and payments' })
  checkout(): void {}
}

@ApiTags('merchant stores')
@ApiBearerAuth()
@Controller('merchant-stores')
export class MerchantStoresDocsController {
  @Post()
  @ApiOperation({ summary: 'Create an Egypt-based merchant store' })
  createStore(@Body() _dto: CreateMerchantStoreDto): void {}

  @Get('mine')
  @ApiOperation({ summary: 'List stores owned by the authenticated merchant' })
  listMyStores(): void {}

  @Get(':storeId')
  @ApiOperation({ summary: 'Get one owned store, localized by Accept-Language' })
  getMyStore(@Param('storeId') _storeId: string): void {}
}

@ApiTags('surprise bags')
@Controller('merchant-stores/:storeId/surprise-bags')
export class SurpriseBagsDocsController {
  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a surprise bag for an owned merchant store' })
  createForStore(
    @Param('storeId') _storeId: string,
    @Body() _dto: CreateSurpriseBagDto,
  ): void {}

  @Get()
  @ApiOperation({ summary: 'List active surprise bags for a store' })
  listActiveForStore(@Param('storeId') _storeId: string): void {}
}

@ApiTags('discovery')
@Controller('discovery')
export class DiscoveryDocsController {
  @Get('bags')
  @ApiOperation({ summary: 'Find nearby active bags from verified stores for the mobile app' })
  findNearbyBags(@Query() _query: DiscoverBagsQueryDto): void {}
}

@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersDocsController {
  @Post()
  @ApiOperation({ summary: 'Consumer reserves a surprise bag and receives a pending payment' })
  createOrder(@Body() _dto: CreateOrderDto): void {}

  @Get('mine')
  @ApiOperation({ summary: 'List authenticated consumer orders' })
  listMyOrders(): void {}

  @Patch(':orderId/claim')
  @ApiOperation({ summary: 'Merchant claims a paid order using the QR secret' })
  claimOrder(@Param('orderId') _orderId: string, @Body() _dto: ClaimOrderDto): void {}
}

@ApiTags('payments')
@ApiBearerAuth()
@Controller('payments')
export class PaymentsDocsController {
  @Post()
  @ApiOperation({ summary: 'Consumer creates a provider payment for a pending order' })
  createPayment(@Body() _dto: CreatePaymentDto): void {}

  @Get('mine')
  @ApiOperation({ summary: 'List authenticated consumer payments' })
  listMyPayments(): void {}

  @Patch(':paymentId/confirm')
  @ApiOperation({ summary: 'Admin confirms successful payment and marks the order paid' })
  confirmPayment(
    @Param('paymentId') _paymentId: string,
    @Body() _dto: ConfirmPaymentDto,
  ): void {}
}

@ApiTags('reviews')
@Controller()
export class ReviewsDocsController {
  @Post('orders/:orderId/review')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consumer reviews a claimed order once' })
  createReview(@Param('orderId') _orderId: string, @Body() _dto: CreateReviewDto): void {}

  @Get('merchant-stores/:storeId/reviews')
  @ApiOperation({ summary: 'List reviews for a merchant store' })
  listForStore(@Param('storeId') _storeId: string): void {}
}

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
export class AdminDocsController {
  @Get('dashboard')
  @ApiOperation({ summary: 'Admin dashboard metrics for users, stores, bags, and orders' })
  getDashboard(): void {}

  @Get('stores')
  @ApiOperation({ summary: 'Admin list of all merchant stores' })
  listStores(): void {}

  @Patch('stores/:storeId')
  @ApiOperation({ summary: 'Admin update a merchant store' })
  updateStore(@Param('storeId') _storeId: string, @Body() _dto: UpdateMerchantStoreDto): void {}

  @Patch('stores/:storeId/verify')
  @ApiOperation({ summary: 'Admin verify a merchant store' })
  verifyStore(@Param('storeId') _storeId: string): void {}

  @Delete('stores/:storeId')
  @ApiOperation({ summary: 'Admin delete a merchant store before it has orders' })
  deleteStore(@Param('storeId') _storeId: string): void {}
}

@ApiTags('users')
@ApiBearerAuth()
@Controller('admin/users')
export class UsersDocsController {
  @Get()
  @ApiOperation({ summary: 'Admin list users' })
  listUsers(): void {}

  @Patch(':userId')
  @ApiOperation({ summary: 'Admin update user profile, role, or phone number' })
  updateUser(@Param('userId') _userId: string, @Body() _dto: UpdateUserDto): void {}
}
