import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { AuditLogService } from '../audit/audit-log.service';
import { auditContextFromRequest } from '../audit/audit-request-context';
import { AuditLogAction, AuditLogResourceType } from '../audit/entities/audit-log.entity';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../users/entities/user.entity';
import { CreateMerchantApplicationDto } from './dto/create-merchant-application.dto';
import { ListMerchantApplicationsQueryDto } from './dto/list-merchant-applications-query.dto';
import { RejectMerchantApplicationDto } from './dto/reject-merchant-application.dto';
import { MerchantApplication } from './entities/merchant-application.entity';
import { MerchantApplicationsService } from './merchant-applications.service';

@ApiTags('merchant applications')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class MerchantApplicationsController {
  constructor(
    private readonly merchantApplicationsService: MerchantApplicationsService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Post('merchant-applications')
  @Roles(UserRole.CONSUMER)
  @ApiOperation({ summary: 'Consumer requests merchant access with store details' })
  @ApiEnvelopeCreated()
  async createApplication(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMerchantApplicationDto,
    @Req() request: Request,
  ): Promise<MerchantApplication> {
    const application = await this.merchantApplicationsService.createApplication(user, dto);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.MERCHANT_APPLICATION_CREATED,
      resourceType: AuditLogResourceType.MERCHANT_APPLICATION,
      resourceId: application.id,
      metadata: { storeName: application.storeName },
      ...auditContextFromRequest(request),
    });

    return application;
  }

  @Get('merchant-applications/mine')
  @Roles(UserRole.CONSUMER, UserRole.MERCHANT)
  @ApiOperation({ summary: 'List authenticated user merchant applications' })
  @ApiEnvelopeOk()
  listMine(@CurrentUser() user: AuthenticatedUser): Promise<MerchantApplication[]> {
    return this.merchantApplicationsService.listMine(user);
  }

  @Get('admin/merchant-applications')
  @Roles(UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Admin list merchant access applications' })
  @ApiEnvelopeOk()
  listApplications(
    @Query() query: ListMerchantApplicationsQueryDto,
  ): Promise<PaginatedResult<MerchantApplication>> {
    return this.merchantApplicationsService.listApplications(query);
  }

  @Patch('admin/merchant-applications/:applicationId/approve')
  @Roles(UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Admin approves a merchant application and creates an unverified store' })
  @ApiEnvelopeOk()
  async approveApplication(
    @CurrentUser() user: AuthenticatedUser,
    @Param('applicationId') applicationId: string,
    @Body() dto: RejectMerchantApplicationDto,
    @Req() request: Request,
  ): Promise<MerchantApplication> {
    const application = await this.merchantApplicationsService.approveApplication(user, applicationId, dto.adminNote);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.MERCHANT_APPLICATION_APPROVED,
      resourceType: AuditLogResourceType.MERCHANT_APPLICATION,
      resourceId: application.id,
      metadata: { userId: application.userId, storeId: application.storeId },
      ...auditContextFromRequest(request),
    });

    return application;
  }

  @Patch('admin/merchant-applications/:applicationId/reject')
  @Roles(UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Admin rejects a merchant application' })
  @ApiEnvelopeOk()
  async rejectApplication(
    @CurrentUser() user: AuthenticatedUser,
    @Param('applicationId') applicationId: string,
    @Body() dto: RejectMerchantApplicationDto,
    @Req() request: Request,
  ): Promise<MerchantApplication> {
    const application = await this.merchantApplicationsService.rejectApplication(user, applicationId, dto.adminNote);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.MERCHANT_APPLICATION_REJECTED,
      resourceType: AuditLogResourceType.MERCHANT_APPLICATION,
      resourceId: application.id,
      metadata: { userId: application.userId, adminNote: application.adminNote },
      ...auditContextFromRequest(request),
    });

    return application;
  }
}
