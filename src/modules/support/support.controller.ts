import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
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
import { AddSupportMessageDto } from './dto/add-support-message.dto';
import { CreateSupportTicketDto } from './dto/create-support-ticket.dto';
import { ListSupportTicketsQueryDto } from './dto/list-support-tickets-query.dto';
import { UpdateSupportTicketDto } from './dto/update-support-ticket.dto';
import { SupportMessage } from './entities/support-message.entity';
import { SupportTicket } from './entities/support-ticket.entity';
import { SupportService } from './support.service';

@ApiTags('support')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard)
export class SupportController {
  constructor(
    private readonly supportService: SupportService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Post('support/tickets')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSUMER, UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Create a support ticket' })
  @ApiEnvelopeCreated()
  async createTicket(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSupportTicketDto,
    @Req() request: Request,
  ): Promise<SupportTicket> {
    const ticket = await this.supportService.createTicket(user, dto);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.SUPPORT_TICKET_CREATED,
      resourceType: AuditLogResourceType.SUPPORT_TICKET,
      resourceId: ticket.id,
      metadata: { issueType: ticket.issueType, channel: ticket.channel },
      ...auditContextFromRequest(request),
    });
    return ticket;
  }

  @Get('support/tickets/mine')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSUMER, UserRole.MERCHANT)
  @ApiOperation({ summary: 'List authenticated user support tickets' })
  @ApiEnvelopeOk()
  listMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListSupportTicketsQueryDto,
  ): Promise<PaginatedResult<SupportTicket>> {
    return this.supportService.listMine(user, query);
  }

  @Get('support/tickets/:ticketId')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSUMER, UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Get a support ticket' })
  @ApiEnvelopeOk()
  getTicket(
    @CurrentUser() user: AuthenticatedUser,
    @Param('ticketId') ticketId: string,
  ): Promise<SupportTicket> {
    return this.supportService.getTicket(ticketId, user);
  }

  @Post('support/tickets/:ticketId/messages')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CONSUMER, UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Add a support ticket message' })
  @ApiEnvelopeCreated()
  async addMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('ticketId') ticketId: string,
    @Body() dto: AddSupportMessageDto,
    @Req() request: Request,
  ): Promise<SupportMessage> {
    const message = await this.supportService.addMessage(ticketId, user, dto);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.SUPPORT_MESSAGE_CREATED,
      resourceType: AuditLogResourceType.SUPPORT_TICKET,
      resourceId: ticketId,
      metadata: { isInternal: message.isInternal },
      ...auditContextFromRequest(request),
    });
    return message;
  }

  @Get('admin/support/tickets')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.SUPPORT_READ)
  @ApiOperation({ summary: 'Admin list support tickets' })
  @ApiEnvelopeOk()
  listAll(@Query() query: ListSupportTicketsQueryDto): Promise<PaginatedResult<SupportTicket>> {
    return this.supportService.listAll(query);
  }

  @Patch('admin/support/tickets/:ticketId')
  @UseGuards(PermissionsGuard)
  @Permissions(Permission.SUPPORT_MANAGE)
  @ApiOperation({ summary: 'Admin update a support ticket' })
  @ApiEnvelopeOk()
  async updateTicket(
    @CurrentUser() user: AuthenticatedUser,
    @Param('ticketId') ticketId: string,
    @Body() dto: UpdateSupportTicketDto,
    @Req() request: Request,
  ): Promise<SupportTicket> {
    const ticket = await this.supportService.updateTicket(ticketId, dto);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.SUPPORT_TICKET_UPDATED,
      resourceType: AuditLogResourceType.SUPPORT_TICKET,
      resourceId: ticketId,
      metadata: dto as Record<string, unknown>,
      ...auditContextFromRequest(request),
    });
    return ticket;
  }
}
