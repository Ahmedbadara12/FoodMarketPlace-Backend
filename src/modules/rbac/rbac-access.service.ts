import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRoleAssignment } from './entities/user-role-assignment.entity';

@Injectable()
export class RbacAccessService {
  private readonly permissionsByUserId = new Map<string, string[]>();

  constructor(
    @InjectRepository(UserRoleAssignment)
    private readonly userRolesRepository: Repository<UserRoleAssignment>,
  ) {}

  async getUserPermissionKeys(userId: string): Promise<string[]> {
    const cachedPermissions = this.permissionsByUserId.get(userId);
    if (cachedPermissions) {
      return cachedPermissions;
    }

    const assignments = await this.userRolesRepository.find({
      where: { userId },
      relations: { role: { rolePermissions: { permission: true } } },
    });
    const permissions = Array.from(
      new Set(
        assignments.flatMap((assignment) =>
          assignment.role.rolePermissions.map((rolePermission) => rolePermission.permission.key),
        ),
      ),
    );

    this.permissionsByUserId.set(userId, permissions);

    return permissions;
  }

  invalidateUser(userId: string): void {
    this.permissionsByUserId.delete(userId);
  }

  invalidateAll(): void {
    this.permissionsByUserId.clear();
  }
}
