import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { RbacPermission } from './rbac-permission.entity';
import { RbacRole } from './rbac-role.entity';

@Entity({ name: 'rbac_role_permissions' })
export class RolePermission {
  @PrimaryColumn({ type: 'uuid' })
  roleId!: string;

  @PrimaryColumn({ type: 'uuid' })
  permissionId!: string;

  @ManyToOne(() => RbacRole, (role) => role.rolePermissions, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'roleId' })
  role!: RbacRole;

  @ManyToOne(() => RbacPermission, (permission) => permission.rolePermissions, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'permissionId' })
  permission!: RbacPermission;
}
