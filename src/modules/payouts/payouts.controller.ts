import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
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
import { CreateMerchantLedgerEntryDto } from './dto/create-merchant-ledger-entry.dto';
import { CreateMerchantPayoutDto } from './dto/create-merchant-payout.dto';
import { ListMerchantPayoutsQueryDto } from './dto/list-merchant-payouts-query.dto';
import { UpdatePayoutSettingsDto } from './dto/update-payout-settings.dto';
import { MerchantLedgerEntry } from './entities/merchant-ledger-entry.entity';
import { MerchantPayout } from './entities/merchant-payout.entity';
import { PayoutsService } from './payouts.service';

@ApiTags('payouts')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard)
export class PayoutsController {
  constructor(
    private readonly payoutsService: PayoutsService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Get('merchant/payouts/overview')
  @UseGuards(RolesGuard)
  @Roles(UserRole.MERCHANT)
  @ApiOperation({ summary: 'Merchant payout overview' })
  @ApiEnvelopeOk()
  getOverview(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>> {
    return this.payoutsService.getMerchantOverview(user);
  }

  @Get('merchant/payouts/history')
  @UseGuards(RolesGuard)
  @Roles(UserRole.MERCHANT)
  @ApiOperation({ summary: 'Merchant payout history' })
  @ApiEnvelopeOk()
  listMerchantPayouts(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListMerchantPayoutsQueryDto,
  ): Promise<PaginatedResult<MerchantPayout>> {
    return this.payoutsService.listMerchantPayouts(user, query);
  }

  @Get('merchant/payouts/ledger')
  @UseGuards(RolesGuard)
  @Roles(UserRole.MERCHANT)
  @ApiOperation({ summary: 'Merchant ledger entries' })
  @ApiEnvelopeOk()
  listMerchantLedger(@CurrentUser() user: AuthenticatedUser): Promise<MerchantLedgerEntry[]> {
    return this.payoutsService.listMerchantLedger(user);
  }

  @Post('merchant/payouts/settings')
  @UseGuards(RolesGuard)
  @Roles(UserRole.MERCHANT)
  @ApiOperation({ summary: 'Merchant update payout settings' })
  @ApiEnvelopeOk()
  updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdatePayoutSettingsDto,
  ): Promise<MerchantPayout | null> {
    return this.payoutsService.updateMerchantPayoutSettings(user, dto);
  }

  @Get('admin/payouts')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.PAYOUTS_READ)
  @ApiOperation({ summary: 'Admin list merchant payouts' })
  @ApiEnvelopeOk()
  listAdminPayouts(@Query() query: ListMerchantPayoutsQueryDto): Promise<PaginatedResult<MerchantPayout>> {
    return this.payoutsService.listAdminPayouts(query);
  }

  @Post('admin/payouts')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.PAYOUTS_MANAGE)
  @ApiOperation({ summary: 'Admin create a merchant payout' })
  @ApiEnvelopeCreated()
  async createPayout(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMerchantPayoutDto,
    @Req() request: Request,
  ): Promise<MerchantPayout> {
    const payout = await this.payoutsService.createPayout(dto, user.id);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.PAYOUT_CREATED,
      resourceType: AuditLogResourceType.PAYOUT,
      resourceId: payout.id,
      metadata: { storeId: payout.storeId, amount: payout.amount, status: payout.status },
      ...auditContextFromRequest(request),
    });
    return payout;
  }

  @Post('admin/payouts/ledger-entries')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.PAYOUTS_MANAGE)
  @ApiOperation({ summary: 'Admin create a merchant ledger entry' })
  @ApiEnvelopeCreated()
  async createLedgerEntry(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMerchantLedgerEntryDto,
    @Req() request: Request,
  ): Promise<MerchantLedgerEntry> {
    const entry = await this.payoutsService.createLedgerEntry(dto);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.PAYOUT_LEDGER_ENTRY_CREATED,
      resourceType: AuditLogResourceType.PAYOUT,
      resourceId: entry.id,
      metadata: { storeId: entry.storeId, type: entry.type, amount: entry.amount },
      ...auditContextFromRequest(request),
    });
    return entry;
  }

  @Get('admin/payouts/stores/:storeId')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.PAYOUTS_READ)
  @ApiOperation({ summary: 'Admin merchant financial detail' })
  @ApiEnvelopeOk()
  getMerchantFinancialDetail(@Param('storeId') storeId: string): Promise<Record<string, unknown>> {
    return this.payoutsService.getAdminMerchantFinancialDetail(storeId);
  }
}
