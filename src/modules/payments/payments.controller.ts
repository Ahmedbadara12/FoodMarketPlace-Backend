import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Language } from '../../common/decorators/language.decorator';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
import { OrderPaymentRateLimit } from '../../common/rate-limits/rate-limit.decorators';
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
import { ConfirmPaymentDto } from './dto/confirm-payment.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { Payment } from './entities/payment.entity';
import { PaymobSession } from './paymob/interfaces/paymob-session.interface';
import { PaymobWebhookPayload } from './paymob/interfaces/paymob-webhook-payload.interface';
import { PaymentsService } from './payments.service';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Post()
  @OrderPaymentRateLimit()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consumer creates a provider payment for a pending order' })
  @ApiEnvelopeCreated()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CONSUMER)
  createPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePaymentDto,
    @Language() language: SupportedLanguage,
  ): Promise<Payment> {
    return this.paymentsService.createPayment(user, dto, language);
  }

  @Get('mine')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List authenticated consumer payments' })
  @ApiEnvelopeOk()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CONSUMER)
  listMyPayments(@CurrentUser() user: AuthenticatedUser): Promise<Payment[]> {
    return this.paymentsService.listMyPayments(user);
  }

  @Post(':paymentId/paymob/session')
  @OrderPaymentRateLimit()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a Paymob checkout session for a pending payment' })
  @ApiEnvelopeCreated()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CONSUMER)
  createPaymobSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('paymentId') paymentId: string,
    @Language() language: SupportedLanguage,
  ): Promise<PaymobSession> {
    return this.paymentsService.createPaymobSession(user, paymentId, language);
  }

  @Post('webhooks/paymob')
  @ApiOperation({ summary: 'Receive and verify Paymob transaction webhook' })
  @ApiEnvelopeCreated()
  handlePaymobWebhook(@Body() payload: PaymobWebhookPayload): Promise<{ success: true }> {
    return this.paymentsService.handlePaymobWebhook(payload);
  }

  @Patch(':paymentId/confirm')
  @OrderPaymentRateLimit()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin confirms successful payment and marks the order paid' })
  @ApiEnvelopeOk()
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRole.ADMIN)
  @Permissions(Permission.PAYMENTS_MANAGE)
  async confirmPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('paymentId') paymentId: string,
    @Body() dto: ConfirmPaymentDto,
    @Language() language: SupportedLanguage,
    @Req() request: Request,
  ): Promise<Payment> {
    const payment = await this.paymentsService.confirmPayment(paymentId, dto, language);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.PAYMENT_CONFIRMED,
      resourceType: AuditLogResourceType.PAYMENT,
      resourceId: paymentId,
      metadata: { providerReference: dto.providerReference, status: payment.status },
      ...auditContextFromRequest(request),
    });

    return payment;
  }
}
