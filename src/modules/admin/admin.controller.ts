import { Body, Controller, Delete, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Language } from '../../common/decorators/language.decorator';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { MerchantStoresService } from '../merchant-stores/merchant-stores.service';
import { ListMerchantStoresQueryDto } from '../merchant-stores/dto/list-merchant-stores-query.dto';
import { UpdateMerchantStoreDto } from '../merchant-stores/dto/update-merchant-store.dto';
import { UserRole } from '../users/entities/user.entity';
import { AdminDashboardService } from './admin-dashboard.service';
import { AdminDashboardSummary } from './interfaces/admin-dashboard-summary.interface';

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(
    private readonly dashboardService: AdminDashboardService,
    private readonly merchantStoresService: MerchantStoresService,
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
  updateStore(
    @Param('storeId') storeId: string,
    @Body() dto: UpdateMerchantStoreDto,
    @Language() language: SupportedLanguage,
  ): Promise<MerchantStore> {
    return this.merchantStoresService.updateStore(storeId, dto, language);
  }

  @Patch('stores/:storeId/verify')
  @ApiOperation({ summary: 'Admin verify a merchant store' })
  @ApiEnvelopeOk()
  verifyStore(
    @Param('storeId') storeId: string,
    @Language() language: SupportedLanguage,
  ): Promise<MerchantStore> {
    return this.merchantStoresService.verifyStore(storeId, language);
  }

  @Delete('stores/:storeId')
  @ApiOperation({ summary: 'Admin delete a merchant store before it has orders' })
  @ApiEnvelopeOk()
  deleteStore(
    @Param('storeId') storeId: string,
    @Language() language: SupportedLanguage,
  ): Promise<void> {
    return this.merchantStoresService.deleteStore(storeId, language);
  }
}
