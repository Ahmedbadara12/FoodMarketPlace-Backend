import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Language } from '../../common/decorators/language.decorator';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../users/entities/user.entity';
import { CreateFoodItemDto } from './dto/create-food-item.dto';
import { UpdateFoodItemDto } from './dto/update-food-item.dto';
import { FoodItem } from './entities/food-item.entity';
import { FoodItemsService } from './food-items.service';

@ApiTags('items')
@ApiBearerAuth()
@Controller('merchant-stores/:storeId/items')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
export class FoodItemsController {
  constructor(private readonly foodItemsService: FoodItemsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a categorized merchant catalog item' })
  @ApiEnvelopeCreated()
  createItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Body() dto: CreateFoodItemDto,
    @Language() language: SupportedLanguage,
  ): Promise<FoodItem> {
    return this.foodItemsService.createItem(user, storeId, dto, language);
  }

  @Get()
  @ApiOperation({ summary: 'List merchant catalog items for a store' })
  @ApiEnvelopeOk()
  listItems(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Language() language: SupportedLanguage,
  ): Promise<FoodItem[]> {
    return this.foodItemsService.listItems(user, storeId, language);
  }

  @Get(':itemId')
  @ApiOperation({ summary: 'Get one merchant catalog item' })
  @ApiEnvelopeOk()
  getItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Param('itemId') itemId: string,
    @Language() language: SupportedLanguage,
  ): Promise<FoodItem> {
    return this.foodItemsService.getItem(user, storeId, itemId, language);
  }

  @Patch(':itemId')
  @ApiOperation({ summary: 'Update a merchant catalog item' })
  @ApiEnvelopeOk()
  updateItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateFoodItemDto,
    @Language() language: SupportedLanguage,
  ): Promise<FoodItem> {
    return this.foodItemsService.updateItem(user, storeId, itemId, dto, language);
  }

  @Delete(':itemId')
  @ApiOperation({ summary: 'Deactivate a merchant catalog item' })
  @ApiEnvelopeOk()
  deleteItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Param('itemId') itemId: string,
    @Language() language: SupportedLanguage,
  ): Promise<{ success: true }> {
    return this.foodItemsService.deleteItem(user, storeId, itemId, language);
  }
}
