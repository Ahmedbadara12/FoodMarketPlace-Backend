import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { RbacPermission } from '../src/modules/rbac/entities/rbac-permission.entity';
import { RbacRole } from '../src/modules/rbac/entities/rbac-role.entity';
import { UserRoleAssignment } from '../src/modules/rbac/entities/user-role-assignment.entity';
import { RbacService } from '../src/modules/rbac/rbac.service';
import { User } from '../src/modules/users/entities/user.entity';

describe('RbacService', () => {
  let rolesRepository: { create: jest.Mock; save: jest.Mock; find: jest.Mock; findOne: jest.Mock; delete: jest.Mock };
  let permissionsRepository: { create: jest.Mock; save: jest.Mock; find: jest.Mock; findOne: jest.Mock; delete: jest.Mock };
  let assignmentsRepository: { delete: jest.Mock; save: jest.Mock };
  let usersRepository: { findOne: jest.Mock };
  let service: RbacService;

  beforeEach(() => {
    rolesRepository = {
      create: jest.fn((input) => input),
      save: jest.fn(async (input) => ({ id: 'role-1', ...input })),
      find: jest.fn(),
      findOne: jest.fn(),
      delete: jest.fn(),
    };
    permissionsRepository = {
      create: jest.fn((input) => input),
      save: jest.fn(async (input) => ({ id: 'permission-1', ...input })),
      find: jest.fn(),
      findOne: jest.fn(),
      delete: jest.fn(),
    };
    assignmentsRepository = {
      delete: jest.fn(),
      save: jest.fn(async (input) => input),
    };
    usersRepository = {
      findOne: jest.fn(),
    };
    service = new RbacService(
      rolesRepository as unknown as Repository<RbacRole>,
      permissionsRepository as unknown as Repository<RbacPermission>,
      assignmentsRepository as unknown as Repository<UserRoleAssignment>,
      usersRepository as unknown as Repository<User>,
    );
  });

  it('creates, updates, and blocks deleting system roles', async () => {
    await expect(
      service.createRole({ key: 'support', name: 'Support', description: 'Support team' }),
    ).resolves.toMatchObject({
      key: 'support',
      name: 'Support',
      isSystem: false,
    });

    rolesRepository.findOne.mockResolvedValueOnce({ id: 'role-1', key: 'support', name: 'Support', isSystem: false });
    rolesRepository.save.mockImplementationOnce(async (input) => input);

    await expect(service.updateRole('role-1', { name: 'Support Lead' })).resolves.toMatchObject({
      name: 'Support Lead',
    });

    rolesRepository.findOne.mockResolvedValueOnce({ id: 'role-1', isSystem: true });
    await expect(service.deleteRole('role-1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('creates permissions and blocks deleting system permissions', async () => {
    await expect(
      service.createPermission({ key: 'reports:read', name: 'Read Reports', description: 'View reports' }),
    ).resolves.toMatchObject({
      key: 'reports:read',
      name: 'Read Reports',
      isSystem: false,
    });

    permissionsRepository.findOne.mockResolvedValueOnce({ id: 'permission-1', isSystem: true });
    await expect(service.deletePermission('permission-1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('replaces role permissions after validating role and permission ids', async () => {
    rolesRepository.findOne.mockResolvedValue({ id: 'role-1' });
    permissionsRepository.findOne.mockResolvedValueOnce({ id: 'permission-1' }).mockResolvedValueOnce({ id: 'permission-2' });

    await expect(
      service.setRolePermissions('role-1', { permissionIds: ['permission-1', 'permission-2'] }),
    ).resolves.toEqual({ success: true });
    expect(assignmentsRepository.save).not.toHaveBeenCalled();
  });

  it('assigns roles to a user after validating all ids', async () => {
    usersRepository.findOne.mockResolvedValue({ id: 'user-1' });
    rolesRepository.findOne.mockResolvedValueOnce({ id: 'role-1' }).mockResolvedValueOnce({ id: 'role-2' });

    await expect(service.setUserRoles('user-1', { roleIds: ['role-1', 'role-2'] })).resolves.toEqual({ success: true });
    expect(assignmentsRepository.delete).toHaveBeenCalledWith({ userId: 'user-1' });
    expect(assignmentsRepository.save).toHaveBeenCalledWith([
      { userId: 'user-1', roleId: 'role-1' },
      { userId: 'user-1', roleId: 'role-2' },
    ]);
  });

  it('returns not found for missing role, permission, or user ids', async () => {
    rolesRepository.findOne.mockResolvedValue(null);
    await expect(service.updateRole('missing-role', { name: 'Missing' })).rejects.toBeInstanceOf(NotFoundException);

    permissionsRepository.findOne.mockResolvedValue(null);
    await expect(service.updatePermission('missing-permission', { name: 'Missing' })).rejects.toBeInstanceOf(
      NotFoundException,
    );

    usersRepository.findOne.mockResolvedValue(null);
    await expect(service.setUserRoles('missing-user', { roleIds: [] })).rejects.toBeInstanceOf(NotFoundException);
  });
});
