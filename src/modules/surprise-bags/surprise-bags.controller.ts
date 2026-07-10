import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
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
import { CreateSurpriseBagDto } from './dto/create-surprise-bag.dto';
import { SurpriseBag } from './entities/surprise-bag.entity';
import { SurpriseBagsService } from './surprise-bags.service';

@ApiTags('surprise bags')
@Controller('merchant-stores/:storeId/surprise-bags')
export class SurpriseBagsController {
  constructor(private readonly surpriseBagsService: SurpriseBagsService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a surprise bag for an owned merchant store' })
  @ApiEnvelopeCreated()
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
  @ApiOperation({ summary: 'List active surprise bags for a store' })
  @ApiEnvelopeOk()
  listActiveForStore(@Param('storeId') storeId: string): Promise<SurpriseBag[]> {
    return this.surpriseBagsService.listActiveForStore(storeId);
  }
}
