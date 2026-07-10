import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Language } from '../../common/decorators/language.decorator';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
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

@ApiTags('merchant stores')
@ApiBearerAuth()
@Controller('merchant-stores')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.MERCHANT, UserRole.ADMIN)
export class MerchantStoresController {
  constructor(private readonly merchantStoresService: MerchantStoresService) {}

  @Post()
  @ApiOperation({ summary: 'Create an Egypt-based merchant store' })
  @ApiEnvelopeCreated()
  createStore(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMerchantStoreDto,
  ): Promise<MerchantStore> {
    return this.merchantStoresService.createStore(user, dto);
  }

  @Get('mine')
  @ApiOperation({ summary: 'List stores owned by the authenticated merchant' })
  @ApiEnvelopeOk()
  listMyStores(@CurrentUser() user: AuthenticatedUser): Promise<MerchantStore[]> {
    return this.merchantStoresService.listMyStores(user);
  }

  @Get(':storeId')
  @ApiOperation({ summary: 'Get one owned store, localized by Accept-Language' })
  @ApiEnvelopeOk()
  getMyStore(
    @Param('storeId') storeId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Language() language: SupportedLanguage,
  ): Promise<MerchantStore> {
    return this.merchantStoresService.getStoreForOwner(storeId, user, language);
  }

  @Patch(':storeId')
  @ApiOperation({ summary: 'Update an owned merchant store' })
  @ApiEnvelopeOk()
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
  @ApiOperation({ summary: 'Delete an owned merchant store before it has orders' })
  @ApiEnvelopeOk()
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
