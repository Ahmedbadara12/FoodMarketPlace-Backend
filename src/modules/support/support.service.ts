import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { normalizePagination, toPaginatedResult } from '../../common/pagination/pagination.util';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../users/entities/user.entity';
import { AddSupportMessageDto } from './dto/add-support-message.dto';
import { CreateSupportTicketDto } from './dto/create-support-ticket.dto';
import { ListSupportTicketsQueryDto } from './dto/list-support-tickets-query.dto';
import { UpdateSupportTicketDto } from './dto/update-support-ticket.dto';
import {
  SupportTicket,
  SupportTicketPriority,
  SupportTicketStatus,
} from './entities/support-ticket.entity';
import { SupportMessage } from './entities/support-message.entity';

@Injectable()
export class SupportService {
  constructor(
    @InjectRepository(SupportTicket)
    private readonly ticketsRepository: Repository<SupportTicket>,
    @InjectRepository(SupportMessage)
    private readonly messagesRepository: Repository<SupportMessage>,
  ) {}

  async createTicket(user: AuthenticatedUser, dto: CreateSupportTicketDto): Promise<SupportTicket> {
    const ticket = this.ticketsRepository.create({
      requesterUserId: user.id,
      assignedAdminUserId: null,
      storeId: dto.storeId ?? null,
      orderId: dto.orderId ?? null,
      subject: dto.subject,
      issueType: dto.issueType,
      channel: dto.channel,
      priority: dto.priority ?? SupportTicketPriority.MEDIUM,
      status: SupportTicketStatus.OPEN,
      description: dto.description,
      metadata: dto.metadata ?? null,
    });

    const savedTicket = await this.ticketsRepository.save(ticket);
    await this.messagesRepository.save(
      this.messagesRepository.create({
        ticketId: savedTicket.id,
        authorUserId: user.id,
        body: dto.description,
        isInternal: false,
        attachments: null,
      }),
    );

    return this.getTicket(savedTicket.id, user);
  }

  async listMine(
    user: AuthenticatedUser,
    query: ListSupportTicketsQueryDto = {},
  ): Promise<PaginatedResult<SupportTicket>> {
    return this.listTickets(query, { requesterUserId: user.id });
  }

  async listAll(query: ListSupportTicketsQueryDto = {}): Promise<PaginatedResult<SupportTicket>> {
    return this.listTickets(query);
  }

  async getTicket(ticketId: string, actor: AuthenticatedUser): Promise<SupportTicket> {
    const ticket = await this.ticketsRepository.findOne({
      where: { id: ticketId },
      relations: {
        requester: true,
        assignedAdmin: true,
        store: true,
        order: true,
        messages: true,
      },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found');
    }

    if (
      actor.role === UserRole.CONSUMER ||
      actor.role === UserRole.MERCHANT
    ) {
      if (ticket.requesterUserId !== actor.id) {
        throw new ForbiddenException('You do not have access to this support ticket');
      }
    }

    ticket.messages = ticket.messages.filter((message) => !message.isInternal || this.isAdmin(actor));
    return ticket;
  }

  async addMessage(
    ticketId: string,
    actor: AuthenticatedUser,
    dto: AddSupportMessageDto,
  ): Promise<SupportMessage> {
    const ticket = await this.getTicket(ticketId, actor);

    if (dto.isInternal && !this.isAdmin(actor)) {
      throw new ForbiddenException('Only admins can create internal notes');
    }

    return this.messagesRepository.save(
      this.messagesRepository.create({
        ticketId: ticket.id,
        authorUserId: actor.id,
        body: dto.body,
        isInternal: dto.isInternal ?? false,
        attachments: dto.attachments ?? null,
      }),
    );
  }

  async updateTicket(
    ticketId: string,
    dto: UpdateSupportTicketDto,
  ): Promise<SupportTicket> {
    const ticket = await this.ticketsRepository.findOne({ where: { id: ticketId } });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found');
    }

    Object.assign(ticket, {
      status: dto.status ?? ticket.status,
      priority: dto.priority ?? ticket.priority,
      assignedAdminUserId:
        dto.assignedAdminUserId === undefined ? ticket.assignedAdminUserId : dto.assignedAdminUserId,
    });

    await this.ticketsRepository.save(ticket);
    return this.getTicket(ticket.id, {
      id: ticket.assignedAdminUserId ?? ticket.requesterUserId,
      email: '',
      role: UserRole.ADMIN,
    });
  }

  private async listTickets(
    query: ListSupportTicketsQueryDto,
    baseWhere: FindOptionsWhere<SupportTicket> = {},
  ): Promise<PaginatedResult<SupportTicket>> {
    const { page, limit, skip } = normalizePagination(query);
    const where: FindOptionsWhere<SupportTicket> = { ...baseWhere };

    if (query.status) {
      where.status = query.status;
    }

    if (query.priority) {
      where.priority = query.priority;
    }

    if (query.issueType) {
      where.issueType = query.issueType;
    }

    if (query.requesterUserId) {
      where.requesterUserId = query.requesterUserId;
    }

    const [items, totalItems] = await this.ticketsRepository.findAndCount({
      where,
      relations: { requester: true, assignedAdmin: true, store: true, order: true },
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return toPaginatedResult(items, totalItems, page, limit);
  }

  private isAdmin(actor: AuthenticatedUser): boolean {
    return actor.role === UserRole.ADMIN || actor.role === UserRole.SUPERADMIN;
  }
}
