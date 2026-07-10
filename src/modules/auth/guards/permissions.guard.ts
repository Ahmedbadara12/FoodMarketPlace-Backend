import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RbacAccessService } from '../../rbac/rbac-access.service';
import { UserRole } from '../../users/entities/user.entity';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { AuthenticatedUser } from '../interfaces/authenticated-user.interface';
import { Permission, ROLE_PERMISSIONS } from '../permissions/permissions';

interface RequestWithUser {
  user?: AuthenticatedUser;
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rbacAccessService?: RbacAccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<Permission[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPermissions?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();

    if (!request.user) {
      return false;
    }

    if (request.user.role === UserRole.SUPERADMIN) {
      return true;
    }

    if (this.rbacAccessService) {
      const userPermissions = await this.rbacAccessService.getUserPermissionKeys(request.user.id);

      return requiredPermissions.every((permission) => userPermissions.includes(permission));
    }

    const userPermissions = ROLE_PERMISSIONS[request.user.role] ?? [];

    return requiredPermissions.every((permission) => userPermissions.includes(permission));
  }
}
