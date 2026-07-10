import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Language } from '../../common/decorators/language.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../users/entities/user.entity';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { CreateMerchantStoreDto } from './dto/create-merchant-store.dto';
import { UpdateMerchantStoreDto } from './dto/update-merchant-store.dto';
import { MerchantStore } from './entities/merchant-store.entity';
import { MerchantStoresService } from './merchant-stores.service';

@Controller('merchant-stores')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.MERCHANT, UserRole.ADMIN)
export class MerchantStoresController {
  constructor(private readonly merchantStoresService: MerchantStoresService) {}

  @Post()
  createStore(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMerchantStoreDto,
  ): Promise<MerchantStore> {
    return this.merchantStoresService.createStore(user, dto);
  }

  @Get('mine')
  listMyStores(@CurrentUser() user: AuthenticatedUser): Promise<MerchantStore[]> {
    return this.merchantStoresService.listMyStores(user);
  }

  @Get(':storeId')
  getMyStore(
    @Param('storeId') storeId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Language() language: SupportedLanguage,
  ): Promise<MerchantStore> {
    return this.merchantStoresService.getStoreForOwner(storeId, user, language);
  }

  @Patch(':storeId')
  updateStore(
    @Param('storeId') storeId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateMerchantStoreDto,
    @Language() language: SupportedLanguage,
  ): Promise<MerchantStore> {
    return this.merchantStoresService
      .getStoreForOwner(storeId, user, language)
      .then(() => this.merchantStoresService.updateStore(storeId, dto, language));
  }

  @Delete(':storeId')
  deleteStore(
    @Param('storeId') storeId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Language() language: SupportedLanguage,
  ): Promise<void> {
    return this.merchantStoresService
      .getStoreForOwner(storeId, user, language)
      .then(() => this.merchantStoresService.deleteStore(storeId, language));
  }
}
