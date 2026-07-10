import { Body, Controller, Delete, Get, Param, Patch, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Language } from '../../common/decorators/language.decorator';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { AdminRateLimit } from '../../common/rate-limits/rate-limit.decorators';
import { ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuditLogService } from '../audit/audit-log.service';
import { auditContextFromRequest } from '../audit/audit-request-context';
import { AuditLogAction, AuditLogResourceType } from '../audit/entities/audit-log.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { MerchantStoresService } from '../merchant-stores/merchant-stores.service';
import { ListMerchantStoresQueryDto } from '../merchant-stores/dto/list-merchant-stores-query.dto';
import { UpdateMerchantStoreDto } from '../merchant-stores/dto/update-merchant-store.dto';
import { UserRole } from '../users/entities/user.entity';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { AdminDashboardService } from './admin-dashboard.service';
import { AdminDashboardSummary } from './interfaces/admin-dashboard-summary.interface';

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
@AdminRateLimit()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(
    private readonly dashboardService: AdminDashboardService,
    private readonly merchantStoresService: MerchantStoresService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Admin dashboard metrics for users, stores, bags, and orders' })
  @ApiEnvelopeOk()
  getDashboard(): Promise<AdminDashboardSummary> {
    return this.dashboardService.getSummary();
  }

  @Get('stores')
  @ApiOperation({ summary: 'Admin list of all merchant stores' })
  @ApiEnvelopeOk()
  listStores(@Query() query: ListMerchantStoresQueryDto): Promise<PaginatedResult<MerchantStore>> {
    return this.merchantStoresService.listAllStores(query);
  }

  @Patch('stores/:storeId')
  @ApiOperation({ summary: 'Admin update a merchant store' })
  @ApiEnvelopeOk()
  async updateStore(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Body() dto: UpdateMerchantStoreDto,
    @Language() language: SupportedLanguage,
    @Req() request: Request,
  ): Promise<MerchantStore> {
    const store = await this.merchantStoresService.updateStore(storeId, dto, language);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.STORE_UPDATED,
      resourceType: AuditLogResourceType.STORE,
      resourceId: storeId,
      metadata: dto as Record<string, unknown>,
      ...auditContextFromRequest(request),
    });

    return store;
  }

  @Patch('stores/:storeId/verify')
  @ApiOperation({ summary: 'Admin verify a merchant store' })
  @ApiEnvelopeOk()
  async verifyStore(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Language() language: SupportedLanguage,
    @Req() request: Request,
  ): Promise<MerchantStore> {
    const store = await this.merchantStoresService.verifyStore(storeId, language);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.STORE_VERIFIED,
      resourceType: AuditLogResourceType.STORE,
      resourceId: storeId,
      metadata: { isVerified: true },
      ...auditContextFromRequest(request),
    });

    return store;
  }

  @Delete('stores/:storeId')
  @ApiOperation({ summary: 'Admin delete a merchant store before it has orders' })
  @ApiEnvelopeOk()
  async deleteStore(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Language() language: SupportedLanguage,
    @Req() request: Request,
  ): Promise<void> {
    await this.merchantStoresService.deleteStore(storeId, language);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.STORE_DELETED,
      resourceType: AuditLogResourceType.STORE,
      resourceId: storeId,
      metadata: null,
      ...auditContextFromRequest(request),
    });
  }
}
