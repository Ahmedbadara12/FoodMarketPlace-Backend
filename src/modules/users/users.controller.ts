import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { AdminRateLimit } from '../../common/rate-limits/rate-limit.decorators';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { AuditLogService } from '../audit/audit-log.service';
import { auditContextFromRequest } from '../audit/audit-request-context';
import { AuditLogAction, AuditLogResourceType } from '../audit/entities/audit-log.entity';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { Permission } from '../auth/permissions/permissions';
import { CreateManagedUserDto } from './dto/create-managed-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@Controller('admin/users')
@AdminRateLimit()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Get()
  @Permissions(Permission.USERS_READ)
  @ApiOperation({ summary: 'Admin list users' })
  @ApiEnvelopeOk()
  listUsers(@Query() query: ListUsersQueryDto): Promise<PaginatedResult<User>> {
    return this.usersService.listUsers(query);
  }

  @Post()
  @Permissions(Permission.USERS_MANAGE)
  @ApiOperation({ summary: 'Admin create a user' })
  @ApiEnvelopeCreated()
  async createUser(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateManagedUserDto,
    @Req() request: Request,
  ): Promise<User> {
    const user = await this.usersService.createManagedUser(dto);
    await this.auditLogService.record({
      actorUserId: actor.id,
      action: AuditLogAction.USER_CREATED,
      resourceType: AuditLogResourceType.USER,
      resourceId: user.id,
      metadata: {
        email: user.email,
        role: user.role ?? dto.role,
      },
      ...auditContextFromRequest(request),
    });

    return user;
  }

  @Get(':userId')
  @Permissions(Permission.USERS_READ)
  @ApiOperation({ summary: 'Admin get a user by id' })
  @ApiEnvelopeOk()
  getUser(@Param('userId') userId: string): Promise<User> {
    return this.usersService.getUser(userId);
  }

  @Patch(':userId')
  @Permissions(Permission.USERS_MANAGE)
  @ApiOperation({ summary: 'Admin update user profile, role, or phone number' })
  @ApiEnvelopeOk()
  async updateUser(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('userId') userId: string,
    @Body() dto: UpdateUserDto,
    @Req() request: Request,
  ): Promise<User> {
    const user = await this.usersService.updateUser(userId, dto);
    await this.auditLogService.record({
      actorUserId: actor.id,
      action: AuditLogAction.USER_UPDATED,
      resourceType: AuditLogResourceType.USER,
      resourceId: userId,
      metadata: dto as Record<string, unknown>,
      ...auditContextFromRequest(request),
    });

    return user;
  }

  @Delete(':userId')
  @Permissions(Permission.USERS_MANAGE)
  @ApiOperation({ summary: 'Admin delete a user' })
  @ApiEnvelopeOk()
  async deleteUser(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('userId') userId: string,
    @Req() request: Request,
  ): Promise<{ success: true }> {
    const result = await this.usersService.deleteUser(userId);
    await this.auditLogService.record({
      actorUserId: actor.id,
      action: AuditLogAction.USER_DELETED,
      resourceType: AuditLogResourceType.USER,
      resourceId: userId,
      ...auditContextFromRequest(request),
    });

    return result;
  }
}
