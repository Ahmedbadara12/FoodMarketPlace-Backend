import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../users/entities/user.entity';
import { ImpactQueryDto } from './dto/impact-query.dto';
import { ImpactService } from './impact.service';

@ApiTags('impact')
@Controller()
export class ImpactController {
  constructor(private readonly impactService: ImpactService) {}

  @Get('impact/map')
  @ApiOperation({ summary: 'Public community impact map data' })
  @ApiEnvelopeOk()
  getImpactMap(@Query() query: ImpactQueryDto): Promise<Record<string, unknown>> {
    return this.impactService.getImpactMap(query);
  }

  @Get('impact/neighborhood')
  @ApiOperation({ summary: 'Public neighborhood impact summary' })
  @ApiEnvelopeOk()
  getNeighborhoodImpact(@Query() query: ImpactQueryDto): Promise<Record<string, unknown>> {
    return this.impactService.getNeighborhoodImpact(query);
  }

  @Get('impact/methodology')
  @ApiOperation({ summary: 'Impact methodology and assumptions' })
  @ApiEnvelopeOk()
  getMethodology(): Promise<Record<string, unknown>> {
    return this.impactService.getMethodology();
  }

  @Get('consumer/impact/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CONSUMER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consumer personal impact profile' })
  @ApiEnvelopeOk()
  getPersonalImpact(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>> {
    return this.impactService.getPersonalImpact(user.id);
  }

  @Get('merchant/impact/summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MERCHANT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Merchant impact summary across owned stores' })
  @ApiEnvelopeOk()
  getMerchantImpact(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>[]> {
    return this.impactService.getMerchantImpact(user.id);
  }

  @Get('admin/impact/dashboard')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin community impact analytics dashboard' })
  @ApiEnvelopeOk()
  getAdminImpactDashboard(@Query() query: ImpactQueryDto): Promise<Record<string, unknown>> {
    return this.impactService.getAdminImpactDashboard(query);
  }
}
