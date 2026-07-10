import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Language } from '../../common/decorators/language.decorator';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../users/entities/user.entity';
import { CreateSurpriseBagDto } from './dto/create-surprise-bag.dto';
import { SurpriseBag } from './entities/surprise-bag.entity';
import { SurpriseBagsService } from './surprise-bags.service';

@Controller('merchant-stores/:storeId/surprise-bags')
export class SurpriseBagsController {
  constructor(private readonly surpriseBagsService: SurpriseBagsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MERCHANT, UserRole.ADMIN)
  createForStore(
    @Param('storeId') storeId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSurpriseBagDto,
    @Language() language: SupportedLanguage,
  ): Promise<SurpriseBag> {
    return this.surpriseBagsService.createForStore(user, storeId, dto, language);
  }

  @Get()
  listActiveForStore(@Param('storeId') storeId: string): Promise<SurpriseBag[]> {
    return this.surpriseBagsService.listActiveForStore(storeId);
  }
}
