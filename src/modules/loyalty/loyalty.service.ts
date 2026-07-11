import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { CreateLoyaltyEventDto } from './dto/create-loyalty-event.dto';
import { CreateReferralDto } from './dto/create-referral.dto';
import { LoyaltyAccount, LoyaltyTier } from './entities/loyalty-account.entity';
import { LoyaltyEvent, LoyaltyEventType } from './entities/loyalty-event.entity';
import { Referral, ReferralStatus } from './entities/referral.entity';

@Injectable()
export class LoyaltyService {
  constructor(
    @InjectRepository(LoyaltyAccount)
    private readonly accountsRepository: Repository<LoyaltyAccount>,
    @InjectRepository(LoyaltyEvent)
    private readonly eventsRepository: Repository<LoyaltyEvent>,
    @InjectRepository(Referral)
    private readonly referralsRepository: Repository<Referral>,
  ) {}

  async getOrCreateAccount(userId: string): Promise<LoyaltyAccount> {
    const existing = await this.accountsRepository.findOne({ where: { userId } });

    if (existing) {
      return existing;
    }

    const referralCode = `EL7-${userId.slice(0, 8).toUpperCase()}`;
    return this.accountsRepository.save(
      this.accountsRepository.create({
        userId,
        pointsBalance: 0,
        tier: LoyaltyTier.STARTER,
        referralCode,
      }),
    );
  }

  async getRewardsHome(user: AuthenticatedUser): Promise<Record<string, unknown>> {
    const account = await this.getOrCreateAccount(user.id);
    const recentEvents = await this.eventsRepository.find({
      where: { accountId: account.id },
      order: { createdAt: 'DESC' },
      take: 10,
    });
    const referrals = await this.referralsRepository.find({
      where: { referrerUserId: user.id },
      order: { createdAt: 'DESC' },
      take: 10,
    });

    return {
      account,
      recentEvents,
      referrals,
      nextTier: this.getNextTier(account.tier),
    };
  }

  async listHistory(user: AuthenticatedUser): Promise<LoyaltyEvent[]> {
    const account = await this.getOrCreateAccount(user.id);
    return this.eventsRepository.find({
      where: { accountId: account.id },
      relations: { order: true, actor: true },
      order: { createdAt: 'DESC' },
    });
  }

  async redeemReward(user: AuthenticatedUser, points: number, description: string): Promise<LoyaltyEvent> {
    const account = await this.getOrCreateAccount(user.id);
    account.pointsBalance -= points;
    await this.updateTier(account);
    await this.accountsRepository.save(account);

    return this.eventsRepository.save(
      this.eventsRepository.create({
        accountId: account.id,
        orderId: null,
        actorUserId: user.id,
        type: LoyaltyEventType.REDEEMED,
        points: -Math.abs(points),
        description,
        metadata: null,
      }),
    );
  }

  async createReferral(user: AuthenticatedUser, dto: CreateReferralDto): Promise<Referral> {
    return this.referralsRepository.save(
      this.referralsRepository.create({
        referrerUserId: user.id,
        referredUserId: dto.referredUserId ?? null,
        status: ReferralStatus.PENDING,
        rewardPoints: 0,
        referralCode: dto.referralCode,
        metadata: null,
      }),
    );
  }

  async listReferrals(user: AuthenticatedUser): Promise<Referral[]> {
    return this.referralsRepository.find({
      where: { referrerUserId: user.id },
      relations: { referredUser: true },
      order: { createdAt: 'DESC' },
    });
  }

  async createEvent(actorUserId: string, dto: CreateLoyaltyEventDto): Promise<LoyaltyEvent> {
    const account = await this.getOrCreateAccount(dto.userId);
    account.pointsBalance += dto.points;
    await this.updateTier(account);
    await this.accountsRepository.save(account);

    return this.eventsRepository.save(
      this.eventsRepository.create({
        accountId: account.id,
        orderId: dto.orderId ?? null,
        actorUserId,
        type: dto.type,
        points: dto.points,
        description: dto.description,
        metadata: dto.metadata ?? null,
      }),
    );
  }

  async getAdminDashboard(): Promise<Record<string, unknown>> {
    const accounts = await this.accountsRepository.find();
    const events = await this.eventsRepository.find();
    const referrals = await this.referralsRepository.find();

    return {
      totalMembers: accounts.length,
      totalPointsOutstanding: accounts.reduce((sum, account) => sum + account.pointsBalance, 0),
      totalEvents: events.length,
      activeReferrals: referrals.filter((referral) => referral.status === ReferralStatus.PENDING).length,
      completedReferrals: referrals.filter((referral) => referral.status === ReferralStatus.COMPLETED).length,
    };
  }

  async listAdminLedger(): Promise<LoyaltyEvent[]> {
    return this.eventsRepository.find({
      relations: { account: true, order: true, actor: true },
      order: { createdAt: 'DESC' },
    });
  }

  private async updateTier(account: LoyaltyAccount): Promise<void> {
    if (account.pointsBalance >= 500) {
      account.tier = LoyaltyTier.HERO;
      return;
    }

    if (account.pointsBalance >= 200) {
      account.tier = LoyaltyTier.SAVER;
      return;
    }

    account.tier = LoyaltyTier.STARTER;
  }

  private getNextTier(tier: LoyaltyTier): LoyaltyTier | null {
    if (tier === LoyaltyTier.STARTER) {
      return LoyaltyTier.SAVER;
    }

    if (tier === LoyaltyTier.SAVER) {
      return LoyaltyTier.HERO;
    }

    return null;
  }
}
