import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { normalizePagination, toPaginatedResult } from '../../common/pagination/pagination.util';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { User, UserRole } from '../users/entities/user.entity';
import { CreateMerchantApplicationDto } from './dto/create-merchant-application.dto';
import { ListMerchantApplicationsQueryDto } from './dto/list-merchant-applications-query.dto';
import {
  MerchantApplication,
  MerchantApplicationStatus,
} from './entities/merchant-application.entity';

@Injectable()
export class MerchantApplicationsService {
  constructor(
    @InjectRepository(MerchantApplication)
    private readonly applicationsRepository: Repository<MerchantApplication>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(MerchantStore)
    private readonly storesRepository: Repository<MerchantStore>,
  ) {}

  async createApplication(
    user: AuthenticatedUser,
    dto: CreateMerchantApplicationDto,
  ): Promise<MerchantApplication> {
    if (user.role !== UserRole.CONSUMER) {
      throw new BadRequestException('Only consumer accounts can request merchant access');
    }

    const existingPending = await this.applicationsRepository.findOne({
      where: { userId: user.id, status: MerchantApplicationStatus.PENDING },
    });

    if (existingPending) {
      throw new ConflictException('You already have a pending merchant application');
    }

    const application = this.applicationsRepository.create({
      userId: user.id,
      storeName: dto.storeName,
      logoUrl: dto.logoUrl ?? null,
      latitude: dto.latitude,
      longitude: dto.longitude,
      address: dto.address,
      pickupStart: dto.pickupStart,
      pickupEnd: dto.pickupEnd,
      message: dto.message ?? null,
      status: MerchantApplicationStatus.PENDING,
      reviewedById: null,
      reviewedAt: null,
      adminNote: null,
      storeId: null,
    });

    return this.applicationsRepository.save(application);
  }

  async listMine(user: AuthenticatedUser): Promise<MerchantApplication[]> {
    return this.applicationsRepository.find({
      where: { userId: user.id },
      order: { createdAt: 'DESC' },
      relations: { store: true },
    });
  }

  async listApplications(
    query: ListMerchantApplicationsQueryDto = {},
  ): Promise<PaginatedResult<MerchantApplication>> {
    const { page, limit, skip } = normalizePagination(query);
    const where = this.buildListWhere(query);
    const [items, totalItems] = await this.applicationsRepository.findAndCount({
      ...(where ? { where } : {}),
      order: { createdAt: 'DESC' },
      relations: { user: true, store: true, reviewedBy: true },
      skip,
      take: limit,
    });

    return toPaginatedResult(items, totalItems, page, limit);
  }

  async approveApplication(
    reviewer: AuthenticatedUser,
    applicationId: string,
    adminNote?: string,
  ): Promise<MerchantApplication> {
    const application = await this.getApplicationForReview(applicationId);
    const user = await this.usersRepository.findOne({ where: { id: application.userId, isActive: true } });

    if (!user) {
      throw new NotFoundException('Application user not found');
    }

    user.role = UserRole.MERCHANT;
    await this.usersRepository.save(user);

    const store = this.storesRepository.create({
      userId: application.userId,
      storeName: application.storeName,
      logoUrl: application.logoUrl,
      latitude: application.latitude,
      longitude: application.longitude,
      address: application.address,
      pickupStart: application.pickupStart,
      pickupEnd: application.pickupEnd,
      isVerified: false,
    });
    const savedStore = await this.storesRepository.save(store);

    Object.assign(application, {
      status: MerchantApplicationStatus.APPROVED,
      reviewedById: reviewer.id,
      reviewedAt: new Date(),
      adminNote: adminNote ?? null,
      storeId: savedStore.id,
      store: savedStore,
    });

    return this.applicationsRepository.save(application);
  }

  async rejectApplication(
    reviewer: AuthenticatedUser,
    applicationId: string,
    adminNote?: string,
  ): Promise<MerchantApplication> {
    const application = await this.getApplicationForReview(applicationId);

    Object.assign(application, {
      status: MerchantApplicationStatus.REJECTED,
      reviewedById: reviewer.id,
      reviewedAt: new Date(),
      adminNote: adminNote ?? null,
    });

    return this.applicationsRepository.save(application);
  }

  private async getApplicationForReview(applicationId: string): Promise<MerchantApplication> {
    const application = await this.applicationsRepository.findOne({
      where: { id: applicationId },
      relations: { user: true, store: true },
    });

    if (!application) {
      throw new NotFoundException('Merchant application not found');
    }

    if (application.status !== MerchantApplicationStatus.PENDING) {
      throw new BadRequestException('Only pending merchant applications can be reviewed');
    }

    return application;
  }

  private buildListWhere(
    query: ListMerchantApplicationsQueryDto,
  ): FindOptionsWhere<MerchantApplication> | undefined {
    return query.status ? { status: query.status } : undefined;
  }
}
