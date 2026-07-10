import { ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { User, UserRole } from '../src/modules/users/entities/user.entity';
import { UsersService } from '../src/modules/users/users.service';

describe('UsersService management', () => {
  let repository: {
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
  };
  let service: UsersService;

  beforeEach(() => {
    repository = {
      create: jest.fn((input) => input as User),
      save: jest.fn(async (user) => user),
      find: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
    };
    service = new UsersService(repository as unknown as Repository<User>);
  });

  it('lists users and updates role/phone fields for admin management', async () => {
    repository.find.mockResolvedValue([{ id: 'user-1' }]);
    repository.findOne.mockResolvedValue({
      id: 'user-1',
      role: UserRole.CONSUMER,
      phoneNumber: null,
    });

    await expect(service.listUsers()).resolves.toEqual([{ id: 'user-1' }]);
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
});
