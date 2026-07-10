import { Body, Controller, Delete, Get, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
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
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPERADMIN)
export class RbacController {
  constructor(private readonly rbacService: RbacService) {}

  @Post('roles')
  @ApiOperation({ summary: 'Superadmin create a dynamic role' })
  @ApiEnvelopeCreated()
  createRole(@Body() dto: CreateRbacRoleDto): Promise<RbacRole> {
    return this.rbacService.createRole(dto);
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
  updateRole(@Param('roleId') roleId: string, @Body() dto: UpdateRbacRoleDto): Promise<RbacRole> {
    return this.rbacService.updateRole(roleId, dto);
  }

  @Delete('roles/:roleId')
  @ApiOperation({ summary: 'Superadmin delete a non-system dynamic role' })
  @ApiEnvelopeOk()
  deleteRole(@Param('roleId') roleId: string): Promise<{ success: true }> {
    return this.rbacService.deleteRole(roleId);
  }

  @Put('roles/:roleId/permissions')
  @ApiOperation({ summary: 'Superadmin replace permissions assigned to a role' })
  @ApiEnvelopeOk()
  setRolePermissions(
    @Param('roleId') roleId: string,
    @Body() dto: SetRolePermissionsDto,
  ): Promise<{ success: true }> {
    return this.rbacService.setRolePermissions(roleId, dto);
  }

  @Post('permissions')
  @ApiOperation({ summary: 'Superadmin create a dynamic permission' })
  @ApiEnvelopeCreated()
  createPermission(@Body() dto: CreateRbacPermissionDto): Promise<RbacPermission> {
    return this.rbacService.createPermission(dto);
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
    @Param('permissionId') permissionId: string,
    @Body() dto: UpdateRbacPermissionDto,
  ): Promise<RbacPermission> {
    return this.rbacService.updatePermission(permissionId, dto);
  }

  @Delete('permissions/:permissionId')
  @ApiOperation({ summary: 'Superadmin delete a non-system dynamic permission' })
  @ApiEnvelopeOk()
  deletePermission(@Param('permissionId') permissionId: string): Promise<{ success: true }> {
    return this.rbacService.deletePermission(permissionId);
  }

  @Put('users/:userId/roles')
  @ApiOperation({ summary: 'Superadmin replace dynamic roles assigned to a user' })
  @ApiEnvelopeOk()
  setUserRoles(@Param('userId') userId: string, @Body() dto: SetUserRolesDto): Promise<{ success: true }> {
    return this.rbacService.setUserRoles(userId, dto);
  }
}
