import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Language } from '../../common/decorators/language.decorator';
import { SupportedLanguage } from '../../common/i18n/i18n.service';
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
import { PaymentsService } from './payments.service';

@ApiTags('payments')
@ApiBearerAuth()
@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @ApiOperation({ summary: 'Consumer creates a provider payment for a pending order' })
  @Roles(UserRole.CONSUMER)
  createPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePaymentDto,
    @Language() language: SupportedLanguage,
  ): Promise<Payment> {
    return this.paymentsService.createPayment(user, dto, language);
  }

  @Get('mine')
  @ApiOperation({ summary: 'List authenticated consumer payments' })
  @Roles(UserRole.CONSUMER)
  listMyPayments(@CurrentUser() user: AuthenticatedUser): Promise<Payment[]> {
    return this.paymentsService.listMyPayments(user);
  }

  @Patch(':paymentId/confirm')
  @ApiOperation({ summary: 'Admin confirms successful payment and marks the order paid' })
  @Roles(UserRole.ADMIN)
  @Permissions(Permission.PAYMENTS_MANAGE)
  confirmPayment(
    @Param('paymentId') paymentId: string,
    @Body() dto: ConfirmPaymentDto,
    @Language() language: SupportedLanguage,
  ): Promise<Payment> {
    return this.paymentsService.confirmPayment(paymentId, dto, language);
  }
}
