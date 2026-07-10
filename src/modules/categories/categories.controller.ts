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
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from './entities/category.entity';

@ApiTags('categories')
@ApiBearerAuth()
@Controller('merchant-stores/:storeId/categories')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a merchant-owned food category for a store' })
  @ApiEnvelopeCreated()
  createCategory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Body() dto: CreateCategoryDto,
    @Language() language: SupportedLanguage,
  ): Promise<Category> {
    return this.categoriesService.createCategory(user, storeId, dto, language);
  }

  @Get()
  @ApiOperation({ summary: 'List merchant-owned food categories for a store' })
  @ApiEnvelopeOk()
  getCategoriesByStore(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Language() language: SupportedLanguage,
  ): Promise<Category[]> {
    return this.categoriesService.getCategoriesByStore(user, storeId, language);
  }

  @Patch(':categoryId')
  @ApiOperation({ summary: 'Update a merchant-owned food category name' })
  @ApiEnvelopeOk()
  updateCategory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Param('categoryId') categoryId: string,
    @Body() dto: UpdateCategoryDto,
    @Language() language: SupportedLanguage,
  ): Promise<Category> {
    return this.categoriesService.updateCategory(user, storeId, categoryId, dto, language);
  }

  @Delete(':categoryId')
  @ApiOperation({ summary: 'Delete an empty category after active bags are reassigned or expired' })
  @ApiEnvelopeOk()
  deleteCategory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('storeId') storeId: string,
    @Param('categoryId') categoryId: string,
    @Language() language: SupportedLanguage,
  ): Promise<{ success: true }> {
    return this.categoriesService.deleteCategory(user, storeId, categoryId, language);
  }
}
