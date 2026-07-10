import { Body, Controller, Delete, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { Language } from '../../common/decorators/language.decorator';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { MerchantStoresService } from '../merchant-stores/merchant-stores.service';
import { UpdateMerchantStoreDto } from '../merchant-stores/dto/update-merchant-store.dto';
import { UserRole } from '../users/entities/user.entity';
import { AdminDashboardService } from './admin-dashboard.service';
import { AdminDashboardSummary } from './interfaces/admin-dashboard-summary.interface';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(
    private readonly dashboardService: AdminDashboardService,
    private readonly merchantStoresService: MerchantStoresService,
  ) {}

  @Get('dashboard')
  getDashboard(): Promise<AdminDashboardSummary> {
    return this.dashboardService.getSummary();
  }

  @Get('stores')
  listStores(): Promise<MerchantStore[]> {
    return this.merchantStoresService.listAllStores();
  }

  @Patch('stores/:storeId')
  updateStore(
    @Param('storeId') storeId: string,
    @Body() dto: UpdateMerchantStoreDto,
    @Language() language: SupportedLanguage,
  ): Promise<MerchantStore> {
    return this.merchantStoresService.updateStore(storeId, dto, language);
  }

  @Patch('stores/:storeId/verify')
  verifyStore(
    @Param('storeId') storeId: string,
    @Language() language: SupportedLanguage,
  ): Promise<MerchantStore> {
    return this.merchantStoresService.verifyStore(storeId, language);
  }

  @Delete('stores/:storeId')
  deleteStore(
    @Param('storeId') storeId: string,
    @Language() language: SupportedLanguage,
  ): Promise<void> {
    return this.merchantStoresService.deleteStore(storeId, language);
  }
}
