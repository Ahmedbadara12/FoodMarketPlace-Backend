import { ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User, UserRole } from '../src/modules/users/entities/user.entity';
import { UsersService } from '../src/modules/users/users.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
}));

describe('UsersService management', () => {
  let repository: {
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
    findAndCount: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  let service: UsersService;

  beforeEach(() => {
    repository = {
      create: jest.fn((input) => input as User),
      save: jest.fn(async (user) => user),
      find: jest.fn(),
      findAndCount: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    service = new UsersService(repository as unknown as Repository<User>);
    jest.clearAllMocks();
  });

  it('paginates and filters users for admin management', async () => {
    repository.findAndCount.mockResolvedValue([[{ id: 'user-1' }], 12]);

    await expect(service.listUsers({ page: 2, limit: 5, role: UserRole.MERCHANT, search: 'mona' })).resolves.toEqual({
      items: [{ id: 'user-1' }],
      pagination: {
        page: 2,
        limit: 5,
        totalItems: 12,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: true,
      },
    });
    expect(repository.findAndCount).toHaveBeenCalledWith({
      where: [
        { isActive: true, role: UserRole.MERCHANT, name: expect.any(Object) },
        { isActive: true, role: UserRole.MERCHANT, email: expect.any(Object) },
      ],
      order: { createdAt: 'DESC' },
      skip: 5,
      take: 5,
    });
  });

  it('updates role/phone fields for admin management', async () => {
    repository.findOne.mockResolvedValue({
      id: 'user-1',
      role: UserRole.CONSUMER,
      phoneNumber: null,
    });

    await expect(
      service.updateUser('user-1', { role: UserRole.MERCHANT, phoneNumber: '+201000000000' }),
    ).resolves.toMatchObject({ role: UserRole.MERCHANT, phoneNumber: '+201000000000' });
  });

  it('rejects duplicate email updates and missing users', async () => {
    repository.findOne.mockResolvedValueOnce(null);

    await expect(service.updateUser('missing', { role: UserRole.ADMIN })).rejects.toBeInstanceOf(NotFoundException);

    repository.findOne.mockResolvedValueOnce({ id: 'user-1', email: 'old@example.com' });
    jest.spyOn(service, 'findByEmail').mockResolvedValue({ id: 'user-2' } as User);

    await expect(service.updateUser('user-1', { email: 'taken@example.com' })).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('creates an admin-managed user with a hashed password', async () => {
    repository.findOne.mockResolvedValue(null);
    repository.save.mockImplementation(async (user) => ({ id: 'user-1', ...user }));
    jest.mocked(bcrypt.hash).mockResolvedValue('hashed-password' as never);

    await expect(
      service.createManagedUser({
        name: 'Support Admin',
        email: 'SUPPORT@EXAMPLE.COM',
        password: 'StrongPass123!',
        role: UserRole.ADMIN,
        phoneNumber: '+201000000009',
      }),
    ).resolves.toMatchObject({
      id: 'user-1',
      email: 'support@example.com',
      password: 'hashed-password',
      role: UserRole.ADMIN,
    });
    expect(bcrypt.hash).toHaveBeenCalledWith('StrongPass123!', 12);
  });

  it('gets and soft deletes users for admin management', async () => {
    const user = { id: 'user-1', email: 'user@example.com' } as User;
    repository.findOne.mockResolvedValueOnce(user);

    await expect(service.getUser('user-1')).resolves.toEqual(user);

    repository.findOne.mockResolvedValueOnce(user);
    await expect(service.deleteUser('user-1')).resolves.toEqual({ success: true });
    expect(repository.save).toHaveBeenCalledWith(expect.objectContaining({
      id: 'user-1',
      isActive: false,
      deletedAt: expect.any(Date),
      refreshTokenHash: null,
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
    }));
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('does not return inactive users from getUser', async () => {
    repository.findOne.mockResolvedValue({ id: 'user-1', isActive: false });

    await expect(service.getUser('user-1')).rejects.toBeInstanceOf(NotFoundException);
  });
});
