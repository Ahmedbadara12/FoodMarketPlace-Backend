import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../common/swagger/api-envelope.decorator';
import { AssistantChatDto } from '../modules/ai/dto/assistant-chat.dto';
import { ListAuditLogsQueryDto } from '../modules/audit/dto/list-audit-logs-query.dto';
import { ChangePasswordDto } from '../modules/auth/dto/change-password.dto';
import { LoginDto } from '../modules/auth/dto/login.dto';
import { RegisterDto } from '../modules/auth/dto/register.dto';
import { ForgotPasswordDto } from '../modules/auth/dto/forgot-password.dto';
import { ResetPasswordDto } from '../modules/auth/dto/reset-password.dto';
import { AddCartItemDto } from '../modules/carts/dto/add-cart-item.dto';
import { UpdateCartItemDto } from '../modules/carts/dto/update-cart-item.dto';
import { CreateCategoryDto } from '../modules/categories/dto/create-category.dto';
import { UpdateCategoryDto } from '../modules/categories/dto/update-category.dto';
import { ListUsersQueryDto } from '../modules/users/dto/list-users-query.dto';
import { UpdateUserDto } from '../modules/users/dto/update-user.dto';
import { DiscoverBagsQueryDto } from '../modules/discovery/dto/discover-bags-query.dto';
import { CreateFoodItemDto } from '../modules/food-items/dto/create-food-item.dto';
import { UpdateFoodItemDto } from '../modules/food-items/dto/update-food-item.dto';
import { CreateMerchantApplicationDto } from '../modules/merchant-applications/dto/create-merchant-application.dto';
import { ListMerchantApplicationsQueryDto } from '../modules/merchant-applications/dto/list-merchant-applications-query.dto';
import { RejectMerchantApplicationDto } from '../modules/merchant-applications/dto/reject-merchant-application.dto';
import { AddStoreStaffDto } from '../modules/merchant-stores/dto/add-store-staff.dto';
import { CreateMerchantStoreDto } from '../modules/merchant-stores/dto/create-merchant-store.dto';
import { ListMerchantStoresQueryDto } from '../modules/merchant-stores/dto/list-merchant-stores-query.dto';
import { UpdateStoreStaffRoleDto } from '../modules/merchant-stores/dto/update-store-staff-role.dto';
import { UpdateMerchantStoreDto } from '../modules/merchant-stores/dto/update-merchant-store.dto';
import { ClaimOrderDto } from '../modules/orders/dto/claim-order.dto';
import { CreateOrderDto } from '../modules/orders/dto/create-order.dto';
import { ListStoreOrdersQueryDto } from '../modules/orders/dto/list-store-orders-query.dto';
import { ConfirmPaymentDto } from '../modules/payments/dto/confirm-payment.dto';
import { CreatePaymentDto } from '../modules/payments/dto/create-payment.dto';
import { CreateRbacPermissionDto } from '../modules/rbac/dto/create-rbac-permission.dto';
import { CreateRbacRoleDto } from '../modules/rbac/dto/create-rbac-role.dto';
import { SetRolePermissionsDto } from '../modules/rbac/dto/set-role-permissions.dto';
import { SetUserRolesDto } from '../modules/rbac/dto/set-user-roles.dto';
import { UpdateRbacPermissionDto } from '../modules/rbac/dto/update-rbac-permission.dto';
import { UpdateRbacRoleDto } from '../modules/rbac/dto/update-rbac-role.dto';
import { CreateReviewDto } from '../modules/reviews/dto/create-review.dto';
import { CreateSurpriseBagDto } from '../modules/surprise-bags/dto/create-surprise-bag.dto';
import { CreateManagedUserDto } from '../modules/users/dto/create-managed-user.dto';

@ApiTags('health')
@Controller('health')
export class HealthDocsController {
  @Get()
  @ApiOperation({ summary: 'Check whether the API process is alive' })
  @ApiEnvelopeOk()
  getHealth(): void {}

  @Get('ready')
  @ApiOperation({ summary: 'Check whether the API and PostgreSQL are ready for traffic' })
  @ApiEnvelopeOk()
  getReadiness(): void {}
}

@ApiTags('uploads')
@Controller('uploads')
export class UploadsDocsController {
  @Post('images')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a store logo or surprise bag image' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiEnvelopeCreated()
  uploadImage(): void {}

  @Get(':filename')
  @ApiOperation({ summary: 'Read a previously uploaded image' })
  readImage(@Param('filename') _filename: string): void {}
}

@ApiTags('audit')
@ApiBearerAuth()
@Controller('admin/audit-logs')
export class AuditDocsController {
  @Get()
  @ApiOperation({ summary: 'Admin list of security and operational audit logs' })
  @ApiEnvelopeOk()
  listAuditLogs(@Query() _query: ListAuditLogsQueryDto): void {}
}

@ApiTags('ai assistant')
@ApiBearerAuth()
@Controller()
export class AiDocsController {
  @Get('merchant-stores/:storeId/analytics')
  @ApiOperation({ summary: 'Free rules-based analytics for a merchant store dashboard' })
  @ApiEnvelopeOk()
  getStoreAnalytics(@Param('storeId') _storeId: string): void {}

  @Post('assistant/chat')
  @ApiOperation({ summary: 'Free rules-based assistant using store analytics, with Arabic and English support' })
  @ApiEnvelopeOk()
  chat(@Body() _dto: AssistantChatDto): void {}
}

@ApiTags('auth')
@Controller('auth')
export class AuthDocsController {
  @Post('register')
  @ApiOperation({ summary: 'Register a consumer, merchant, or admin user' })
  @ApiEnvelopeCreated()
  register(@Body() _dto: RegisterDto): void {}

  @Post('login')
  @ApiOperation({ summary: 'Login and receive a JWT access token' })
  @ApiEnvelopeCreated()
  login(@Body() _dto: LoginDto): void {}

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Return the authenticated user profile for frontend routing' })
  @ApiEnvelopeOk()
  me(): void {}

  @Post('refresh')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Rotate refresh cookie and return a new access token' })
  @ApiEnvelopeCreated()
  refresh(): void {}

  @Post('logout')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Clear refresh token cookie and revoke stored refresh token' })
  @ApiEnvelopeCreated()
  logout(): void {}

  @Post('logout-all')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke all refresh sessions for the authenticated user' })
  @ApiEnvelopeCreated()
  logoutAll(): void {}

  @Post('change-password')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change password after verifying the current password' })
  @ApiEnvelopeCreated()
  changePassword(@Body() _dto: ChangePasswordDto): void {}

  @Post('forgot-password')
  @ApiOperation({ summary: 'Request a password reset notification without revealing account existence' })
  @ApiEnvelopeCreated()
  forgotPassword(@Body() _dto: ForgotPasswordDto): void {}

  @Post('reset-password')
  @ApiOperation({ summary: 'Reset password using a secure single-use reset token' })
  @ApiEnvelopeCreated()
  resetPassword(@Body() _dto: ResetPasswordDto): void {}
}

@ApiTags('cart')
@ApiBearerAuth()
@Controller('cart')
export class CartsDocsController {
  @Get()
  @ApiOperation({ summary: 'Get or create the authenticated consumer cart' })
  @ApiEnvelopeOk()
  getCart(): void {}

  @Post('items')
  @ApiOperation({ summary: 'Add a surprise bag to the single-store cart' })
  @ApiEnvelopeCreated()
  addItem(@Body() _dto: AddCartItemDto): void {}

  @Patch('items/:itemId')
  @ApiOperation({ summary: 'Update cart item quantity' })
  @ApiEnvelopeOk()
  updateItem(@Param('itemId') _itemId: string, @Body() _dto: UpdateCartItemDto): void {}

  @Delete('items/:itemId')
  @ApiOperation({ summary: 'Remove a cart item' })
  @ApiEnvelopeOk()
  removeItem(@Param('itemId') _itemId: string): void {}

  @Delete()
  @ApiOperation({ summary: 'Clear the authenticated consumer cart' })
  @ApiEnvelopeOk()
  clearCart(): void {}

  @Post('checkout')
  @ApiOperation({ summary: 'Checkout cart into pending orders and payments' })
  @ApiEnvelopeCreated()
  checkout(): void {}
}

@ApiTags('categories')
@ApiBearerAuth()
@Controller('merchant-stores/:storeId/categories')
export class CategoriesDocsController {
  @Post()
  @ApiOperation({ summary: 'Create a merchant-owned food category for a store' })
  @ApiEnvelopeCreated()
  createCategory(@Param('storeId') _storeId: string, @Body() _dto: CreateCategoryDto): void {}

  @Get()
  @ApiOperation({ summary: 'List merchant-owned food categories for a store' })
  @ApiEnvelopeOk()
  getCategoriesByStore(@Param('storeId') _storeId: string): void {}

  @Patch(':categoryId')
  @ApiOperation({ summary: 'Update a merchant-owned food category name' })
  @ApiEnvelopeOk()
  updateCategory(
    @Param('storeId') _storeId: string,
    @Param('categoryId') _categoryId: string,
    @Body() _dto: UpdateCategoryDto,
  ): void {}

  @Delete(':categoryId')
  @ApiOperation({ summary: 'Delete an empty category after active bags are reassigned or expired' })
  @ApiEnvelopeOk()
  deleteCategory(@Param('storeId') _storeId: string, @Param('categoryId') _categoryId: string): void {}
}

@ApiTags('items')
@ApiBearerAuth()
@Controller('merchant-stores/:storeId/items')
export class FoodItemsDocsController {
  @Post()
  @ApiOperation({ summary: 'Create a categorized merchant catalog item' })
  @ApiEnvelopeCreated()
  createItem(@Param('storeId') _storeId: string, @Body() _dto: CreateFoodItemDto): void {}

  @Get()
  @ApiOperation({ summary: 'List merchant catalog items for a store' })
  @ApiEnvelopeOk()
  listItems(@Param('storeId') _storeId: string): void {}

  @Get(':itemId')
  @ApiOperation({ summary: 'Get one merchant catalog item' })
  @ApiEnvelopeOk()
  getItem(@Param('storeId') _storeId: string, @Param('itemId') _itemId: string): void {}

  @Patch(':itemId')
  @ApiOperation({ summary: 'Update a merchant catalog item' })
  @ApiEnvelopeOk()
  updateItem(
    @Param('storeId') _storeId: string,
    @Param('itemId') _itemId: string,
    @Body() _dto: UpdateFoodItemDto,
  ): void {}

  @Delete(':itemId')
  @ApiOperation({ summary: 'Deactivate a merchant catalog item' })
  @ApiEnvelopeOk()
  deleteItem(@Param('storeId') _storeId: string, @Param('itemId') _itemId: string): void {}
}

@ApiTags('frontend')
@Controller()
export class FrontendBffDocsController {
  @Get('frontend/mobile-home')
  @ApiOperation({ summary: 'Mobile home payload for Ionic: nearby stores, featured bags, and categories' })
  @ApiEnvelopeOk()
  getMobileHome(@Query() _query: DiscoverBagsQueryDto): void {}

  @Get('merchant-stores/:storeId/dashboard-summary')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Merchant dashboard payload for Angular/Ionic store management screens' })
  @ApiEnvelopeOk()
  getMerchantDashboardSummary(@Param('storeId') _storeId: string): void {}
}

@ApiTags('merchant applications')
@ApiBearerAuth()
@Controller()
export class MerchantApplicationsDocsController {
  @Post('merchant-applications')
  @ApiOperation({ summary: 'Consumer requests merchant access with store details' })
  @ApiEnvelopeCreated()
  createApplication(@Body() _dto: CreateMerchantApplicationDto): void {}

  @Get('merchant-applications/mine')
  @ApiOperation({ summary: 'List authenticated user merchant applications' })
  @ApiEnvelopeOk()
  listMine(): void {}

  @Get('admin/merchant-applications')
  @ApiOperation({ summary: 'Admin list merchant access applications' })
  @ApiEnvelopeOk()
  listApplications(@Query() _query: ListMerchantApplicationsQueryDto): void {}

  @Patch('admin/merchant-applications/:applicationId/approve')
  @ApiOperation({ summary: 'Admin approves a merchant application and creates an unverified store' })
  @ApiEnvelopeOk()
  approveApplication(@Param('applicationId') _applicationId: string, @Body() _dto: RejectMerchantApplicationDto): void {}

  @Patch('admin/merchant-applications/:applicationId/reject')
  @ApiOperation({ summary: 'Admin rejects a merchant application' })
  @ApiEnvelopeOk()
  rejectApplication(@Param('applicationId') _applicationId: string, @Body() _dto: RejectMerchantApplicationDto): void {}
}

@ApiTags('merchant stores')
@ApiBearerAuth()
@Controller('merchant-stores')
export class MerchantStoresDocsController {
  @Post()
  @ApiOperation({ summary: 'Create an Egypt-based merchant store' })
  @ApiEnvelopeCreated()
  createStore(@Body() _dto: CreateMerchantStoreDto): void {}

  @Get('mine')
  @ApiOperation({ summary: 'List stores owned by the authenticated merchant' })
  @ApiEnvelopeOk()
  listMyStores(): void {}

  @Get(':storeId')
  @ApiOperation({ summary: 'Get one owned store, localized by Accept-Language' })
  @ApiEnvelopeOk()
  getMyStore(@Param('storeId') _storeId: string): void {}

  @Post(':storeId/staff')
  @ApiOperation({ summary: 'Add an existing merchant user as store staff' })
  @ApiEnvelopeCreated()
  addStaff(@Param('storeId') _storeId: string, @Body() _dto: AddStoreStaffDto): void {}

  @Get(':storeId/staff')
  @ApiOperation({ summary: 'List active staff for a merchant store' })
  @ApiEnvelopeOk()
  listStaff(@Param('storeId') _storeId: string): void {}

  @Patch(':storeId/staff/:staffId')
  @ApiOperation({ summary: 'Update a store staff role' })
  @ApiEnvelopeOk()
  updateStaffRole(
    @Param('storeId') _storeId: string,
    @Param('staffId') _staffId: string,
    @Body() _dto: UpdateStoreStaffRoleDto,
  ): void {}

  @Delete(':storeId/staff/:staffId')
  @ApiOperation({ summary: 'Remove a store staff member' })
  @ApiEnvelopeOk()
  removeStaff(@Param('storeId') _storeId: string, @Param('staffId') _staffId: string): void {}
}

@ApiTags('surprise bags')
@Controller('merchant-stores/:storeId/surprise-bags')
export class SurpriseBagsDocsController {
  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a surprise bag for an owned merchant store' })
  @ApiEnvelopeCreated()
  createForStore(
    @Param('storeId') _storeId: string,
    @Body() _dto: CreateSurpriseBagDto,
  ): void {}

  @Get()
  @ApiOperation({ summary: 'List active surprise bags for a store' })
  @ApiEnvelopeOk()
  listActiveForStore(@Param('storeId') _storeId: string): void {}
}

@ApiTags('discovery')
@Controller('discovery')
export class DiscoveryDocsController {
  @Get('bags')
  @ApiOperation({ summary: 'Find nearby active bags from verified stores for the mobile app' })
  @ApiEnvelopeOk()
  findNearbyBags(@Query() _query: DiscoverBagsQueryDto): void {}

  @Get('nearby-bags')
  @ApiOperation({ summary: 'Find nearby active bags sorted closest-first with exact distance' })
  @ApiEnvelopeOk()
  findNearbyBagsByDistance(@Query() _query: DiscoverBagsQueryDto): void {}
}

@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersDocsController {
  @Post()
  @ApiOperation({ summary: 'Consumer reserves a surprise bag and receives a pending payment' })
  @ApiEnvelopeCreated()
  createOrder(@Body() _dto: CreateOrderDto): void {}

  @Get('mine')
  @ApiOperation({ summary: 'List authenticated consumer orders' })
  @ApiEnvelopeOk()
  listMyOrders(): void {}

  @Get('stores/:storeId')
  @ApiOperation({ summary: 'Merchant queue of orders for one store' })
  @ApiEnvelopeOk()
  listStoreOrders(@Param('storeId') _storeId: string, @Query() _query: ListStoreOrdersQueryDto): void {}

  @Patch(':orderId/claim')
  @ApiOperation({ summary: 'Merchant claims a paid order using the QR secret' })
  @ApiEnvelopeOk()
  claimOrder(@Param('orderId') _orderId: string, @Body() _dto: ClaimOrderDto): void {}

  @Patch(':orderId/cancel')
  @ApiOperation({ summary: 'Merchant cancels a pending or paid store order' })
  @ApiEnvelopeOk()
  cancelStoreOrder(@Param('orderId') _orderId: string): void {}
}

@ApiTags('payments')
@ApiBearerAuth()
@Controller('payments')
export class PaymentsDocsController {
  @Post()
  @ApiOperation({ summary: 'Consumer creates a provider payment for a pending order' })
  @ApiEnvelopeCreated()
  createPayment(@Body() _dto: CreatePaymentDto): void {}

  @Get('mine')
  @ApiOperation({ summary: 'List authenticated consumer payments' })
  @ApiEnvelopeOk()
  listMyPayments(): void {}

  @Patch(':paymentId/confirm')
  @ApiOperation({ summary: 'Admin confirms successful payment and marks the order paid' })
  @ApiEnvelopeOk()
  confirmPayment(
    @Param('paymentId') _paymentId: string,
    @Body() _dto: ConfirmPaymentDto,
  ): void {}

  @Post(':paymentId/paymob/session')
  @ApiOperation({ summary: 'Create a Paymob checkout session for a pending payment' })
  @ApiEnvelopeCreated()
  createPaymobSession(@Param('paymentId') _paymentId: string): void {}

  @Post('webhooks/paymob')
  @ApiOperation({ summary: 'Receive and verify Paymob transaction webhook' })
  @ApiEnvelopeCreated()
  handlePaymobWebhook(@Body() _payload: unknown): void {}
}

@ApiTags('reviews')
@Controller()
export class ReviewsDocsController {
  @Post('orders/:orderId/review')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consumer reviews a claimed order once' })
  @ApiEnvelopeCreated()
  createReview(@Param('orderId') _orderId: string, @Body() _dto: CreateReviewDto): void {}

  @Get('merchant-stores/:storeId/reviews')
  @ApiOperation({ summary: 'List reviews for a merchant store' })
  @ApiEnvelopeOk()
  listForStore(@Param('storeId') _storeId: string): void {}
}

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
export class AdminDocsController {
  @Get('dashboard')
  @ApiOperation({ summary: 'Admin dashboard metrics for users, stores, bags, and orders' })
  @ApiEnvelopeOk()
  getDashboard(): void {}

  @Get('stores')
  @ApiOperation({ summary: 'Admin list of all merchant stores' })
  @ApiEnvelopeOk()
  listStores(@Query() _query: ListMerchantStoresQueryDto): void {}

  @Patch('stores/:storeId')
  @ApiOperation({ summary: 'Admin update a merchant store' })
  @ApiEnvelopeOk()
  updateStore(@Param('storeId') _storeId: string, @Body() _dto: UpdateMerchantStoreDto): void {}

  @Patch('stores/:storeId/verify')
  @ApiOperation({ summary: 'Admin verify a merchant store' })
  @ApiEnvelopeOk()
  verifyStore(@Param('storeId') _storeId: string): void {}

  @Delete('stores/:storeId')
  @ApiOperation({ summary: 'Admin delete a merchant store before it has orders' })
  @ApiEnvelopeOk()
  deleteStore(@Param('storeId') _storeId: string): void {}
}

@ApiTags('rbac')
@ApiBearerAuth()
@Controller('admin')
export class RbacDocsController {
  @Post('roles')
  @ApiOperation({ summary: 'Superadmin create a dynamic role' })
  @ApiEnvelopeCreated()
  createRole(@Body() _dto: CreateRbacRoleDto): void {}

  @Get('roles')
  @ApiOperation({ summary: 'Superadmin list dynamic roles' })
  @ApiEnvelopeOk()
  listRoles(): void {}

  @Get('roles/:roleId')
  @ApiOperation({ summary: 'Superadmin get a dynamic role' })
  @ApiEnvelopeOk()
  getRole(@Param('roleId') _roleId: string): void {}

  @Patch('roles/:roleId')
  @ApiOperation({ summary: 'Superadmin update a dynamic role' })
  @ApiEnvelopeOk()
  updateRole(@Param('roleId') _roleId: string, @Body() _dto: UpdateRbacRoleDto): void {}

  @Delete('roles/:roleId')
  @ApiOperation({ summary: 'Superadmin delete a non-system dynamic role' })
  @ApiEnvelopeOk()
  deleteRole(@Param('roleId') _roleId: string): void {}

  @Put('roles/:roleId/permissions')
  @ApiOperation({ summary: 'Superadmin replace permissions assigned to a role' })
  @ApiEnvelopeOk()
  setRolePermissions(@Param('roleId') _roleId: string, @Body() _dto: SetRolePermissionsDto): void {}

  @Post('permissions')
  @ApiOperation({ summary: 'Superadmin create a dynamic permission' })
  @ApiEnvelopeCreated()
  createPermission(@Body() _dto: CreateRbacPermissionDto): void {}

  @Get('permissions')
  @ApiOperation({ summary: 'Superadmin list dynamic permissions' })
  @ApiEnvelopeOk()
  listPermissions(): void {}

  @Patch('permissions/:permissionId')
  @ApiOperation({ summary: 'Superadmin update a dynamic permission' })
  @ApiEnvelopeOk()
  updatePermission(
    @Param('permissionId') _permissionId: string,
    @Body() _dto: UpdateRbacPermissionDto,
  ): void {}

  @Delete('permissions/:permissionId')
  @ApiOperation({ summary: 'Superadmin delete a non-system dynamic permission' })
  @ApiEnvelopeOk()
  deletePermission(@Param('permissionId') _permissionId: string): void {}

  @Put('users/:userId/roles')
  @ApiOperation({ summary: 'Superadmin replace dynamic roles assigned to a user' })
  @ApiEnvelopeOk()
  setUserRoles(@Param('userId') _userId: string, @Body() _dto: SetUserRolesDto): void {}
}

@ApiTags('users')
@ApiBearerAuth()
@Controller('admin/users')
export class UsersDocsController {
  @Post()
  @ApiOperation({ summary: 'Admin create a user' })
  @ApiEnvelopeCreated()
  createUser(@Body() _dto: CreateManagedUserDto): void {}

  @Get()
  @ApiOperation({ summary: 'Admin list users' })
  @ApiEnvelopeOk()
  listUsers(@Query() _query: ListUsersQueryDto): void {}

  @Get(':userId')
  @ApiOperation({ summary: 'Admin get a user by id' })
  @ApiEnvelopeOk()
  getUser(@Param('userId') _userId: string): void {}

  @Patch(':userId')
  @ApiOperation({ summary: 'Admin update user profile, role, or phone number' })
  @ApiEnvelopeOk()
  updateUser(@Param('userId') _userId: string, @Body() _dto: UpdateUserDto): void {}

  @Delete(':userId')
  @ApiOperation({ summary: 'Admin delete a user' })
  @ApiEnvelopeOk()
  deleteUser(@Param('userId') _userId: string): void {}
}
