import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../src/modules/auth/interfaces/authenticated-user.interface';
import { MerchantStore } from '../src/modules/merchant-stores/entities/merchant-store.entity';
import { StoreStaff, StoreStaffRole } from '../src/modules/merchant-stores/entities/store-staff.entity';
import { StoreStaffService } from '../src/modules/merchant-stores/store-staff.service';
import { User, UserRole } from '../src/modules/users/entities/user.entity';

describe('StoreStaffService', () => {
  const owner: AuthenticatedUser = {
    id: 'owner-1',
    email: 'owner@example.com',
    role: UserRole.MERCHANT,
  };
  const staffUser: AuthenticatedUser = {
    id: 'staff-1',
    email: 'staff@example.com',
    role: UserRole.MERCHANT,
  };

  let storesRepository: { findOne: jest.Mock };
  let usersRepository: { findOne: jest.Mock };
  let staffRepository: {
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
  };
  let service: StoreStaffService;

  beforeEach(() => {
    storesRepository = { findOne: jest.fn() };
    usersRepository = { findOne: jest.fn() };
    staffRepository = {
      create: jest.fn((input) => input),
      save: jest.fn(async (input) => ({ id: 'staff-link-1', ...input })),
      find: jest.fn(),
      findOne: jest.fn(),
    };
    service = new StoreStaffService(
      storesRepository as unknown as Repository<MerchantStore>,
      usersRepository as unknown as Repository<User>,
      staffRepository as unknown as Repository<StoreStaff>,
    );
  });

  it('adds an existing merchant user as active store staff when requested by the store owner', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: owner.id });
    usersRepository.findOne.mockResolvedValue({ id: staffUser.id, email: staffUser.email, role: UserRole.MERCHANT });
    staffRepository.findOne.mockResolvedValue(null);

    await expect(
      service.addStaff(owner, 'store-1', { email: staffUser.email, role: StoreStaffRole.MANAGER }),
    ).resolves.toMatchObject({
      id: 'staff-link-1',
      storeId: 'store-1',
      userId: staffUser.id,
      role: StoreStaffRole.MANAGER,
      isActive: true,
    });
  });

  it('rejects non-owners and duplicate active staff assignments', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: 'other-owner' });

    await expect(
      service.addStaff(owner, 'store-1', { email: staffUser.email, role: StoreStaffRole.MANAGER }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: owner.id });
    usersRepository.findOne.mockResolvedValue({ id: staffUser.id, email: staffUser.email, role: UserRole.MERCHANT });
    staffRepository.findOne.mockResolvedValue({ id: 'staff-link-1', isActive: true });

    await expect(
      service.addStaff(owner, 'store-1', { email: staffUser.email, role: StoreStaffRole.CASHIER }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('lists, updates, and removes staff only for store owners', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: owner.id });
    staffRepository.find.mockResolvedValue([{ id: 'staff-link-1', role: StoreStaffRole.CASHIER }]);

    await expect(service.listStaff(owner, 'store-1')).resolves.toEqual([
      { id: 'staff-link-1', role: StoreStaffRole.CASHIER },
    ]);

    staffRepository.findOne.mockResolvedValue({ id: 'staff-link-1', storeId: 'store-1', role: StoreStaffRole.CASHIER });
    await expect(
      service.updateStaffRole(owner, 'store-1', 'staff-link-1', { role: StoreStaffRole.MANAGER }),
    ).resolves.toMatchObject({ role: StoreStaffRole.MANAGER });

    staffRepository.findOne.mockResolvedValue({ id: 'staff-link-1', storeId: 'store-1', isActive: true });
    await expect(service.removeStaff(owner, 'store-1', 'staff-link-1')).resolves.toEqual({ success: true });
    expect(staffRepository.save).toHaveBeenLastCalledWith(expect.objectContaining({
      id: 'staff-link-1',
      isActive: false,
    }));
  });

  it('allows manager staff to access store management and rejects viewers for write access', async () => {
    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: owner.id });
    staffRepository.findOne.mockResolvedValueOnce({
      userId: staffUser.id,
      storeId: 'store-1',
      role: StoreStaffRole.MANAGER,
      isActive: true,
    });

    await expect(
      service.assertCanAccessStore(staffUser, 'store-1', [StoreStaffRole.MANAGER]),
    ).resolves.toBeUndefined();

    staffRepository.findOne.mockResolvedValueOnce({
      userId: staffUser.id,
      storeId: 'store-1',
      role: StoreStaffRole.VIEWER,
      isActive: true,
    });

    await expect(
      service.assertCanAccessStore(staffUser, 'store-1', [StoreStaffRole.MANAGER]),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('returns compact active staff roles for frontend route guards', async () => {
    staffRepository.find.mockResolvedValue([
      { storeId: 'store-1', role: StoreStaffRole.MANAGER },
      { storeId: 'store-2', role: StoreStaffRole.VIEWER },
    ]);

    await expect(service.listStaffRolesForUser(staffUser.id)).resolves.toEqual([
      { storeId: 'store-1', role: StoreStaffRole.MANAGER },
      { storeId: 'store-2', role: StoreStaffRole.VIEWER },
    ]);
    expect(staffRepository.find).toHaveBeenCalledWith({
      where: { userId: staffUser.id, isActive: true },
      order: { createdAt: 'DESC' },
    });
  });

  it('returns not found for missing stores or users', async () => {
    storesRepository.findOne.mockResolvedValue(null);

    await expect(
      service.addStaff(owner, 'missing-store', { email: staffUser.email, role: StoreStaffRole.MANAGER }),
    ).rejects.toBeInstanceOf(NotFoundException);

    storesRepository.findOne.mockResolvedValue({ id: 'store-1', userId: owner.id });
    usersRepository.findOne.mockResolvedValue(null);

    await expect(
      service.addStaff(owner, 'store-1', { email: 'missing@example.com', role: StoreStaffRole.MANAGER }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
