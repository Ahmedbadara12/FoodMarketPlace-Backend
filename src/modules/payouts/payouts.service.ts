import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { normalizePagination, toPaginatedResult } from '../../common/pagination/pagination.util';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { MerchantStore } from '../merchant-stores/entities/merchant-store.entity';
import { CreateMerchantLedgerEntryDto } from './dto/create-merchant-ledger-entry.dto';
import { CreateMerchantPayoutDto } from './dto/create-merchant-payout.dto';
import { ListMerchantPayoutsQueryDto } from './dto/list-merchant-payouts-query.dto';
import { UpdatePayoutSettingsDto } from './dto/update-payout-settings.dto';
import { MerchantLedgerEntry } from './entities/merchant-ledger-entry.entity';
import { MerchantPayout, MerchantPayoutStatus } from './entities/merchant-payout.entity';

@Injectable()
export class PayoutsService {
  constructor(
    @InjectRepository(MerchantPayout)
    private readonly payoutsRepository: Repository<MerchantPayout>,
    @InjectRepository(MerchantLedgerEntry)
    private readonly ledgerRepository: Repository<MerchantLedgerEntry>,
    @InjectRepository(MerchantStore)
    private readonly storesRepository: Repository<MerchantStore>,
  ) {}

  async getMerchantOverview(user: AuthenticatedUser): Promise<Record<string, unknown>> {
    const stores = await this.storesRepository.find({ where: { userId: user.id } });
    const storeIds = stores.map((store) => store.id);

    if (storeIds.length === 0) {
      return {
        stores: [],
        currentBalance: '0.00',
        pendingPayouts: '0.00',
        lastPayoutAmount: null,
      };
    }

    const ledgerEntries = await this.ledgerRepository.find({ where: storeIds.map((storeId) => ({ storeId })) });
    const payouts = await this.payoutsRepository.find({
      where: storeIds.map((storeId) => ({ storeId })),
      order: { createdAt: 'DESC' },
    });

    const currentBalance = ledgerEntries
      .reduce((sum, entry) => sum + Number(entry.amount), 0)
      .toFixed(2);
    const pendingPayouts = payouts
      .filter((payout) => payout.status === MerchantPayoutStatus.PENDING || payout.status === MerchantPayoutStatus.APPROVED)
      .reduce((sum, payout) => sum + Number(payout.amount), 0)
      .toFixed(2);

    return {
      stores,
      currentBalance,
      pendingPayouts,
      lastPayoutAmount: payouts.find((payout) => payout.status === MerchantPayoutStatus.PAID)?.amount ?? null,
      lastPayoutAt: payouts.find((payout) => payout.status === MerchantPayoutStatus.PAID)?.paidAt ?? null,
    };
  }

  async listMerchantPayouts(
    user: AuthenticatedUser,
    query: ListMerchantPayoutsQueryDto = {},
  ): Promise<PaginatedResult<MerchantPayout>> {
    const stores = await this.storesRepository.find({ where: { userId: user.id } });
    return this.listPayoutsInternal(query, stores.map((store) => store.id));
  }

  async listMerchantLedger(user: AuthenticatedUser): Promise<MerchantLedgerEntry[]> {
    const stores = await this.storesRepository.find({ where: { userId: user.id } });
    const storeIds = stores.map((store) => store.id);

    if (storeIds.length === 0) {
      return [];
    }

    return this.ledgerRepository.find({
      where: storeIds.map((storeId) => ({ storeId })),
      relations: { payout: true, order: true, store: true },
      order: { createdAt: 'DESC' },
    });
  }

  async updateMerchantPayoutSettings(
    user: AuthenticatedUser,
    dto: UpdatePayoutSettingsDto,
  ): Promise<MerchantPayout | null> {
    const stores = await this.storesRepository.find({ where: { userId: user.id } });
    const targetStoreId = dto.storeId ?? stores[0]?.id;

    if (!targetStoreId) {
      return null;
    }

    let latestPayout = await this.payoutsRepository.findOne({
      where: { storeId: targetStoreId },
      order: { createdAt: 'DESC' },
    });

    if (!latestPayout) {
      latestPayout = this.payoutsRepository.create({
        storeId: targetStoreId,
        amount: '0.00',
        currency: 'EGP',
        status: MerchantPayoutStatus.PENDING,
        payoutFrequency: dto.payoutFrequency ?? 'weekly',
        destinationType: dto.destinationType ?? 'bank_account',
        destinationMasked: dto.destinationMasked ?? null,
        note: 'Payout settings bootstrap record',
        approvedByUserId: null,
        paidAt: null,
      });
    } else {
      latestPayout.payoutFrequency = dto.payoutFrequency ?? latestPayout.payoutFrequency;
      latestPayout.destinationType = dto.destinationType ?? latestPayout.destinationType;
      latestPayout.destinationMasked = dto.destinationMasked ?? latestPayout.destinationMasked;
    }

    return this.payoutsRepository.save(latestPayout);
  }

  async listAdminPayouts(query: ListMerchantPayoutsQueryDto = {}): Promise<PaginatedResult<MerchantPayout>> {
    return this.listPayoutsInternal(query);
  }

  async createPayout(dto: CreateMerchantPayoutDto, approvedByUserId?: string): Promise<MerchantPayout> {
    const payout = this.payoutsRepository.create({
      storeId: dto.storeId,
      amount: dto.amount,
      currency: 'EGP',
      status: dto.status ?? MerchantPayoutStatus.PENDING,
      payoutFrequency: dto.payoutFrequency ?? 'weekly',
      destinationType: dto.destinationType ?? 'bank_account',
      destinationMasked: dto.destinationMasked ?? null,
      note: dto.note ?? null,
      approvedByUserId: approvedByUserId ?? null,
      paidAt: dto.status === MerchantPayoutStatus.PAID ? new Date() : null,
    });

    return this.payoutsRepository.save(payout);
  }

  async createLedgerEntry(dto: CreateMerchantLedgerEntryDto): Promise<MerchantLedgerEntry> {
    const entry = this.ledgerRepository.create({
      storeId: dto.storeId,
      orderId: dto.orderId ?? null,
      payoutId: null,
      type: dto.type,
      amount: dto.amount,
      currency: 'EGP',
      description: dto.description,
      metadata: dto.metadata ?? null,
    });

    return this.ledgerRepository.save(entry);
  }

  async getAdminMerchantFinancialDetail(storeId: string): Promise<Record<string, unknown>> {
    const store = await this.storesRepository.findOne({ where: { id: storeId }, relations: { user: true } });

    if (!store) {
      throw new NotFoundException('Merchant store not found');
    }

    const payouts = await this.payoutsRepository.find({ where: { storeId }, order: { createdAt: 'DESC' } });
    const ledgerEntries = await this.ledgerRepository.find({
      where: { storeId },
      relations: { payout: true, order: true },
      order: { createdAt: 'DESC' },
    });

    return {
      store,
      payouts,
      ledgerEntries,
      lifetimeEarnings: ledgerEntries.reduce((sum, entry) => sum + Number(entry.amount), 0).toFixed(2),
    };
  }

  private async listPayoutsInternal(
    query: ListMerchantPayoutsQueryDto,
    allowedStoreIds?: string[],
  ): Promise<PaginatedResult<MerchantPayout>> {
    const { page, limit, skip } = normalizePagination(query);
    const where = [];

    if (allowedStoreIds?.length) {
      for (const storeId of allowedStoreIds) {
        where.push({
          storeId,
          ...(query.status ? { status: query.status } : {}),
        });
      }
    } else if (query.storeId || query.status) {
      where.push({
        ...(query.storeId ? { storeId: query.storeId } : {}),
        ...(query.status ? { status: query.status } : {}),
      });
    }

    const [items, totalItems] = await this.payoutsRepository.findAndCount({
      ...(where.length > 0 ? { where } : {}),
      relations: { store: true, approvedBy: true },
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return toPaginatedResult(items, totalItems, page, limit);
  }
}
