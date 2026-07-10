import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { RbacPermission } from './entities/rbac-permission.entity';
import { RbacRole } from './entities/rbac-role.entity';
import { RolePermission } from './entities/role-permission.entity';
import { UserRoleAssignment } from './entities/user-role-assignment.entity';
import { RbacAccessService } from './rbac-access.service';
import { RbacController } from './rbac.controller';
import { RbacService } from './rbac.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([RbacRole, RbacPermission, RolePermission, UserRoleAssignment, User])],
  controllers: [RbacController],
  providers: [RbacService, RbacAccessService],
  exports: [TypeOrmModule, RbacService, RbacAccessService],
})
export class RbacModule {}
