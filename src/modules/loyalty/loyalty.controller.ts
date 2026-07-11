import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { AuditLogService } from '../audit/audit-log.service';
import { auditContextFromRequest } from '../audit/audit-request-context';
import { AuditLogAction, AuditLogResourceType } from '../audit/entities/audit-log.entity';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { Permission } from '../auth/permissions/permissions';
import { UserRole } from '../users/entities/user.entity';
import { CreateLoyaltyEventDto } from './dto/create-loyalty-event.dto';
import { CreateReferralDto } from './dto/create-referral.dto';
import { RedeemRewardDto } from './dto/redeem-reward.dto';
import { LoyaltyEvent } from './entities/loyalty-event.entity';
import { Referral } from './entities/referral.entity';
import { LoyaltyService } from './loyalty.service';

@ApiTags('loyalty')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard)
export class LoyaltyController {
  constructor(
    private readonly loyaltyService: LoyaltyService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Get('loyalty/home')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSUMER)
  @ApiOperation({ summary: 'Consumer rewards home' })
  @ApiEnvelopeOk()
  getRewardsHome(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>> {
    return this.loyaltyService.getRewardsHome(user);
  }

  @Get('loyalty/history')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSUMER)
  @ApiOperation({ summary: 'Consumer loyalty history' })
  @ApiEnvelopeOk()
  listHistory(@CurrentUser() user: AuthenticatedUser): Promise<LoyaltyEvent[]> {
    return this.loyaltyService.listHistory(user);
  }

  @Post('loyalty/redeem')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSUMER)
  @ApiOperation({ summary: 'Consumer redeem reward points' })
  @ApiEnvelopeCreated()
  async redeemReward(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: RedeemRewardDto,
    @Req() request: Request,
  ): Promise<LoyaltyEvent> {
    const event = await this.loyaltyService.redeemReward(user, body.points, body.description);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.LOYALTY_EVENT_CREATED,
      resourceType: AuditLogResourceType.LOYALTY,
      resourceId: event.id,
      metadata: { type: event.type, points: event.points },
      ...auditContextFromRequest(request),
    });
    return event;
  }

  @Post('loyalty/referrals')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSUMER)
  @ApiOperation({ summary: 'Consumer create referral record' })
  @ApiEnvelopeCreated()
  async createReferral(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateReferralDto,
    @Req() request: Request,
  ): Promise<Referral> {
    const referral = await this.loyaltyService.createReferral(user, dto);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.LOYALTY_REFERRAL_CREATED,
      resourceType: AuditLogResourceType.LOYALTY,
      resourceId: referral.id,
      metadata: { referralCode: referral.referralCode },
      ...auditContextFromRequest(request),
    });
    return referral;
  }

  @Get('loyalty/referrals')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSUMER)
  @ApiOperation({ summary: 'Consumer referral history' })
  @ApiEnvelopeOk()
  listReferrals(@CurrentUser() user: AuthenticatedUser): Promise<Referral[]> {
    return this.loyaltyService.listReferrals(user);
  }

  @Get('admin/loyalty/dashboard')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.LOYALTY_READ)
  @ApiOperation({ summary: 'Admin loyalty dashboard' })
  @ApiEnvelopeOk()
  getAdminDashboard(): Promise<Record<string, unknown>> {
    return this.loyaltyService.getAdminDashboard();
  }

  @Get('admin/loyalty/ledger')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.LOYALTY_READ)
  @ApiOperation({ summary: 'Admin loyalty event ledger' })
  @ApiEnvelopeOk()
  listAdminLedger(): Promise<LoyaltyEvent[]> {
    return this.loyaltyService.listAdminLedger();
  }

  @Post('admin/loyalty/events')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.LOYALTY_MANAGE)
  @ApiOperation({ summary: 'Admin create a loyalty event or adjustment' })
  @ApiEnvelopeCreated()
  async createEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateLoyaltyEventDto,
    @Req() request: Request,
  ): Promise<LoyaltyEvent> {
    const event = await this.loyaltyService.createEvent(user.id, dto);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.LOYALTY_EVENT_CREATED,
      resourceType: AuditLogResourceType.LOYALTY,
      resourceId: event.id,
      metadata: { userId: dto.userId, type: dto.type, points: dto.points },
      ...auditContextFromRequest(request),
    });
    return event;
  }
}
