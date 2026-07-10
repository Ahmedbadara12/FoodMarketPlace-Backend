import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AdminRateLimit } from '../../common/rate-limits/rate-limit.decorators';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { AuditLogService } from '../audit/audit-log.service';
import { auditContextFromRequest } from '../audit/audit-request-context';
import { AuditLogAction, AuditLogResourceType } from '../audit/entities/audit-log.entity';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UserRole } from '../users/entities/user.entity';
import { CreateRbacPermissionDto } from './dto/create-rbac-permission.dto';
import { CreateRbacRoleDto } from './dto/create-rbac-role.dto';
import { SetRolePermissionsDto } from './dto/set-role-permissions.dto';
import { SetUserRolesDto } from './dto/set-user-roles.dto';
import { UpdateRbacPermissionDto } from './dto/update-rbac-permission.dto';
import { UpdateRbacRoleDto } from './dto/update-rbac-role.dto';
import { RbacPermission } from './entities/rbac-permission.entity';
import { RbacRole } from './entities/rbac-role.entity';
import { RbacService } from './rbac.service';

@ApiTags('rbac')
@ApiBearerAuth()
@Controller('admin')
@AdminRateLimit()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPERADMIN)
export class RbacController {
  constructor(
    private readonly rbacService: RbacService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Post('roles')
  @ApiOperation({ summary: 'Superadmin create a dynamic role' })
  @ApiEnvelopeCreated()
  async createRole(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateRbacRoleDto,
    @Req() request: Request,
  ): Promise<RbacRole> {
    const role = await this.rbacService.createRole(dto);
    await this.auditLogService.record({
      actorUserId: actor.id,
      action: AuditLogAction.RBAC_ROLE_CREATED,
      resourceType: AuditLogResourceType.RBAC_ROLE,
      resourceId: role.id,
      metadata: { ...dto },
      ...auditContextFromRequest(request),
    });

    return role;
  }

  @Get('roles')
  @ApiOperation({ summary: 'Superadmin list dynamic roles' })
  @ApiEnvelopeOk()
  listRoles(): Promise<RbacRole[]> {
    return this.rbacService.listRoles();
  }

  @Get('roles/:roleId')
  @ApiOperation({ summary: 'Superadmin get a dynamic role' })
  @ApiEnvelopeOk()
  getRole(@Param('roleId') roleId: string): Promise<RbacRole> {
    return this.rbacService.getRole(roleId);
  }

  @Patch('roles/:roleId')
  @ApiOperation({ summary: 'Superadmin update a dynamic role' })
  @ApiEnvelopeOk()
  async updateRole(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('roleId') roleId: string,
    @Body() dto: UpdateRbacRoleDto,
    @Req() request: Request,
  ): Promise<RbacRole> {
    const role = await this.rbacService.updateRole(roleId, dto);
    await this.auditLogService.record({
      actorUserId: actor.id,
      action: AuditLogAction.RBAC_ROLE_UPDATED,
      resourceType: AuditLogResourceType.RBAC_ROLE,
      resourceId: roleId,
      metadata: { ...dto },
      ...auditContextFromRequest(request),
    });

    return role;
  }

  @Delete('roles/:roleId')
  @ApiOperation({ summary: 'Superadmin delete a non-system dynamic role' })
  @ApiEnvelopeOk()
  async deleteRole(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('roleId') roleId: string,
    @Req() request: Request,
  ): Promise<{ success: true }> {
    const result = await this.rbacService.deleteRole(roleId);
    await this.auditLogService.record({
      actorUserId: actor.id,
      action: AuditLogAction.RBAC_ROLE_DELETED,
      resourceType: AuditLogResourceType.RBAC_ROLE,
      resourceId: roleId,
      ...auditContextFromRequest(request),
    });

    return result;
  }

  @Put('roles/:roleId/permissions')
  @ApiOperation({ summary: 'Superadmin replace permissions assigned to a role' })
  @ApiEnvelopeOk()
  setRolePermissions(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('roleId') roleId: string,
    @Body() dto: SetRolePermissionsDto,
    @Req() request: Request,
  ): Promise<{ success: true }> {
    return this.rbacService.setRolePermissions(roleId, dto).then(async (result) => {
      await this.auditLogService.record({
        actorUserId: actor.id,
        action: AuditLogAction.RBAC_ROLE_PERMISSIONS_UPDATED,
        resourceType: AuditLogResourceType.RBAC_ROLE,
        resourceId: roleId,
        metadata: { ...dto },
        ...auditContextFromRequest(request),
      });

      return result;
    });
  }

  @Post('permissions')
  @ApiOperation({ summary: 'Superadmin create a dynamic permission' })
  @ApiEnvelopeCreated()
  async createPermission(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateRbacPermissionDto,
    @Req() request: Request,
  ): Promise<RbacPermission> {
    const permission = await this.rbacService.createPermission(dto);
    await this.auditLogService.record({
      actorUserId: actor.id,
      action: AuditLogAction.RBAC_PERMISSION_CREATED,
      resourceType: AuditLogResourceType.RBAC_PERMISSION,
      resourceId: permission.id,
      metadata: { ...dto },
      ...auditContextFromRequest(request),
    });

    return permission;
  }

  @Get('permissions')
  @ApiOperation({ summary: 'Superadmin list dynamic permissions' })
  @ApiEnvelopeOk()
  listPermissions(): Promise<RbacPermission[]> {
    return this.rbacService.listPermissions();
  }

  @Patch('permissions/:permissionId')
  @ApiOperation({ summary: 'Superadmin update a dynamic permission' })
  @ApiEnvelopeOk()
  updatePermission(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('permissionId') permissionId: string,
    @Body() dto: UpdateRbacPermissionDto,
    @Req() request: Request,
  ): Promise<RbacPermission> {
    return this.rbacService.updatePermission(permissionId, dto).then(async (permission) => {
      await this.auditLogService.record({
        actorUserId: actor.id,
        action: AuditLogAction.RBAC_PERMISSION_UPDATED,
        resourceType: AuditLogResourceType.RBAC_PERMISSION,
        resourceId: permissionId,
        metadata: { ...dto },
        ...auditContextFromRequest(request),
      });

      return permission;
    });
  }

  @Delete('permissions/:permissionId')
  @ApiOperation({ summary: 'Superadmin delete a non-system dynamic permission' })
  @ApiEnvelopeOk()
  async deletePermission(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('permissionId') permissionId: string,
    @Req() request: Request,
  ): Promise<{ success: true }> {
    const result = await this.rbacService.deletePermission(permissionId);
    await this.auditLogService.record({
      actorUserId: actor.id,
      action: AuditLogAction.RBAC_PERMISSION_DELETED,
      resourceType: AuditLogResourceType.RBAC_PERMISSION,
      resourceId: permissionId,
      ...auditContextFromRequest(request),
    });

    return result;
  }

  @Put('users/:userId/roles')
  @ApiOperation({ summary: 'Superadmin replace dynamic roles assigned to a user' })
  @ApiEnvelopeOk()
  async setUserRoles(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('userId') userId: string,
    @Body() dto: SetUserRolesDto,
    @Req() request: Request,
  ): Promise<{ success: true }> {
    const result = await this.rbacService.setUserRoles(userId, dto);
    await this.auditLogService.record({
      actorUserId: actor.id,
      action: AuditLogAction.USER_ROLES_UPDATED,
      resourceType: AuditLogResourceType.USER,
      resourceId: userId,
      metadata: { ...dto },
      ...auditContextFromRequest(request),
    });

    return result;
  }
}
