import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import {
  MerchantApplication,
  MerchantApplicationStatus,
} from '../src/modules/merchant-applications/entities/merchant-application.entity';
import { MerchantApplicationsService } from '../src/modules/merchant-applications/merchant-applications.service';
import { MerchantStore } from '../src/modules/merchant-stores/entities/merchant-store.entity';
import { User, UserRole } from '../src/modules/users/entities/user.entity';

describe('MerchantApplicationsService', () => {
  const consumer = { id: 'consumer-1', email: 'consumer@example.com', role: UserRole.CONSUMER };
  const admin = { id: 'admin-1', email: 'admin@example.com', role: UserRole.ADMIN };
  const dto = {
    storeName: 'Downtown Bakery',
    logoUrl: 'https://cdn.example.com/downtown-bakery.png',
    latitude: 30.0444,
    longitude: 31.2357,
    address: 'Tahrir Square, Cairo',
    pickupStart: '18:00',
    pickupEnd: '21:00',
    message: 'We have daily bread surplus.',
  };

  let applicationsRepository: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
    findAndCount: jest.Mock;
    find: jest.Mock;
  };
  let usersRepository: { findOne: jest.Mock; save: jest.Mock };
  let storesRepository: { create: jest.Mock; save: jest.Mock };
  let service: MerchantApplicationsService;

  beforeEach(() => {
    applicationsRepository = {
      create: jest.fn((input) => input),
      save: jest.fn(async (input) => ({ id: 'application-1', ...input })),
      findOne: jest.fn(),
      findAndCount: jest.fn(),
      find: jest.fn(),
    };
    usersRepository = {
      findOne: jest.fn(),
      save: jest.fn(async (input) => input),
    };
    storesRepository = {
      create: jest.fn((input) => input),
      save: jest.fn(async (input) => ({ id: 'store-1', ...input })),
    };
    service = new MerchantApplicationsService(
      applicationsRepository as unknown as Repository<MerchantApplication>,
      usersRepository as unknown as Repository<User>,
      storesRepository as unknown as Repository<MerchantStore>,
    );
  });

  it('creates a pending merchant application for a consumer', async () => {
    applicationsRepository.findOne.mockResolvedValue(null);

    await expect(service.createApplication(consumer, dto)).resolves.toMatchObject({
      id: 'application-1',
      userId: consumer.id,
      status: MerchantApplicationStatus.PENDING,
      storeName: dto.storeName,
      latitude: dto.latitude,
      longitude: dto.longitude,
    });
    expect(applicationsRepository.findOne).toHaveBeenCalledWith({
      where: { userId: consumer.id, status: MerchantApplicationStatus.PENDING },
    });
  });

  it('blocks non-consumers and duplicate pending applications', async () => {
    await expect(
      service.createApplication({ id: 'merchant-1', email: 'merchant@example.com', role: UserRole.MERCHANT }, dto),
    ).rejects.toBeInstanceOf(BadRequestException);

    applicationsRepository.findOne.mockResolvedValue({ id: 'application-1' });
    await expect(service.createApplication(consumer, dto)).rejects.toBeInstanceOf(ConflictException);
  });

  it('approves a pending application by making the user a merchant and creating an unverified store', async () => {
    const application = {
      id: 'application-1',
      userId: consumer.id,
      status: MerchantApplicationStatus.PENDING,
      ...dto,
    } as MerchantApplication;
    usersRepository.findOne.mockResolvedValue({ id: consumer.id, role: UserRole.CONSUMER });
    applicationsRepository.findOne.mockResolvedValue(application);

    await expect(service.approveApplication(admin, 'application-1')).resolves.toMatchObject({
      status: MerchantApplicationStatus.APPROVED,
      reviewedById: admin.id,
      storeId: 'store-1',
    });
    expect(usersRepository.save).toHaveBeenCalledWith(expect.objectContaining({ role: UserRole.MERCHANT }));
    expect(storesRepository.save).toHaveBeenCalledWith(expect.objectContaining({
      userId: consumer.id,
      storeName: dto.storeName,
      isVerified: false,
    }));
  });

  it('rejects non-pending or missing applications during review', async () => {
    applicationsRepository.findOne.mockResolvedValueOnce(null);
    await expect(service.approveApplication(admin, 'missing')).rejects.toBeInstanceOf(NotFoundException);

    applicationsRepository.findOne.mockResolvedValueOnce({
      id: 'application-1',
      status: MerchantApplicationStatus.REJECTED,
    });
    await expect(service.approveApplication(admin, 'application-1')).rejects.toBeInstanceOf(BadRequestException);
  });
});
