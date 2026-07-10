import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { CreateRbacPermissionDto } from './dto/create-rbac-permission.dto';
import { CreateRbacRoleDto } from './dto/create-rbac-role.dto';
import { SetRolePermissionsDto } from './dto/set-role-permissions.dto';
import { SetUserRolesDto } from './dto/set-user-roles.dto';
import { UpdateRbacPermissionDto } from './dto/update-rbac-permission.dto';
import { UpdateRbacRoleDto } from './dto/update-rbac-role.dto';
import { RbacPermission } from './entities/rbac-permission.entity';
import { RbacRole } from './entities/rbac-role.entity';
import { RolePermission } from './entities/role-permission.entity';
import { UserRoleAssignment } from './entities/user-role-assignment.entity';
import { RbacAccessService } from './rbac-access.service';

@Injectable()
export class RbacService {
  constructor(
    @InjectRepository(RbacRole)
    private readonly rolesRepository: Repository<RbacRole>,
    @InjectRepository(RbacPermission)
    private readonly permissionsRepository: Repository<RbacPermission>,
    @InjectRepository(UserRoleAssignment)
    private readonly userRolesRepository: Repository<UserRoleAssignment>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionsRepository?: Repository<RolePermission>,
    private readonly rbacAccessService?: RbacAccessService,
  ) {}

  async createRole(dto: CreateRbacRoleDto): Promise<RbacRole> {
    const role = await this.rolesRepository.save(
      this.rolesRepository.create({
        key: dto.key,
        name: dto.name,
        description: dto.description ?? null,
        isSystem: false,
      }),
    );
    this.rbacAccessService?.invalidateAll();

    return role;
  }

  listRoles(): Promise<RbacRole[]> {
    return this.rolesRepository.find({
      relations: { rolePermissions: { permission: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async getRole(roleId: string): Promise<RbacRole> {
    const role = await this.rolesRepository.findOne({
      where: { id: roleId },
      relations: { rolePermissions: { permission: true } },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    return role;
  }

  async updateRole(roleId: string, dto: UpdateRbacRoleDto): Promise<RbacRole> {
    const role = await this.getRole(roleId);
    role.name = dto.name ?? role.name;
    role.description = dto.description === undefined ? role.description : dto.description;

    const updatedRole = await this.rolesRepository.save(role);
    this.rbacAccessService?.invalidateAll();

    return updatedRole;
  }

  async deleteRole(roleId: string): Promise<{ success: true }> {
    const role = await this.getRole(roleId);

    if (role.isSystem) {
      throw new BadRequestException('System roles cannot be deleted');
    }

    await this.rolesRepository.delete(roleId);
    this.rbacAccessService?.invalidateAll();

    return { success: true };
  }

  async createPermission(dto: CreateRbacPermissionDto): Promise<RbacPermission> {
    const permission = await this.permissionsRepository.save(
      this.permissionsRepository.create({
        key: dto.key,
        name: dto.name,
        description: dto.description ?? null,
        isSystem: false,
      }),
    );
    this.rbacAccessService?.invalidateAll();

    return permission;
  }

  listPermissions(): Promise<RbacPermission[]> {
    return this.permissionsRepository.find({ order: { createdAt: 'DESC' } });
  }

  async getPermission(permissionId: string): Promise<RbacPermission> {
    const permission = await this.permissionsRepository.findOne({ where: { id: permissionId } });

    if (!permission) {
      throw new NotFoundException('Permission not found');
    }

    return permission;
  }

  async updatePermission(permissionId: string, dto: UpdateRbacPermissionDto): Promise<RbacPermission> {
    const permission = await this.getPermission(permissionId);
    permission.name = dto.name ?? permission.name;
    permission.description = dto.description === undefined ? permission.description : dto.description;

    const updatedPermission = await this.permissionsRepository.save(permission);
    this.rbacAccessService?.invalidateAll();

    return updatedPermission;
  }

  async deletePermission(permissionId: string): Promise<{ success: true }> {
    const permission = await this.getPermission(permissionId);

    if (permission.isSystem) {
      throw new BadRequestException('System permissions cannot be deleted');
    }

    await this.permissionsRepository.delete(permissionId);
    this.rbacAccessService?.invalidateAll();

    return { success: true };
  }

  async setRolePermissions(roleId: string, dto: SetRolePermissionsDto): Promise<{ success: true }> {
    await this.getRole(roleId);

    for (const permissionId of dto.permissionIds) {
      await this.getPermission(permissionId);
    }

    if (this.rolePermissionsRepository) {
      await this.rolePermissionsRepository.delete({ roleId });
      await this.rolePermissionsRepository.save(
        dto.permissionIds.map((permissionId) => ({ roleId, permissionId })),
      );
    }
    this.rbacAccessService?.invalidateAll();

    return { success: true };
  }

  async setUserRoles(userId: string, dto: SetUserRolesDto): Promise<{ success: true }> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    for (const roleId of dto.roleIds) {
      await this.getRole(roleId);
    }

    await this.userRolesRepository.delete({ userId });
    await this.userRolesRepository.save(dto.roleIds.map((roleId) => ({ userId, roleId })));
    this.rbacAccessService?.invalidateUser(userId);

    return { success: true };
  }
}
