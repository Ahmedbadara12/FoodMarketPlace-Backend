import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { RbacRole } from './rbac-role.entity';

@Entity({ name: 'rbac_user_roles' })
export class UserRoleAssignment {
  @PrimaryColumn({ type: 'uuid' })
  userId!: string;

  @PrimaryColumn({ type: 'uuid' })
  roleId!: string;

  @ManyToOne(() => User, (user) => user.roleAssignments, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @ManyToOne(() => RbacRole, (role) => role.userAssignments, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'roleId' })
  role!: RbacRole;
}
