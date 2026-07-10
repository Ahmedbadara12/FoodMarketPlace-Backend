import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService, SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { User, UserRole } from '../users/entities/user.entity';
import { AddStoreStaffDto } from './dto/add-store-staff.dto';
import { UpdateStoreStaffRoleDto } from './dto/update-store-staff-role.dto';
import { MerchantStore } from './entities/merchant-store.entity';
import { StoreStaff, StoreStaffRole } from './entities/store-staff.entity';

@Injectable()
export class StoreStaffService {
  constructor(
    @InjectRepository(MerchantStore)
    private readonly storesRepository: Repository<MerchantStore>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(StoreStaff)
    private readonly staffRepository: Repository<StoreStaff>,
    private readonly i18n: I18nService = new I18nService(),
  ) {}

  async addStaff(
    actor: AuthenticatedUser,
    storeId: string,
    dto: AddStoreStaffDto,
    language: SupportedLanguage = 'en',
  ): Promise<StoreStaff> {
    await this.assertCanManageStaff(actor, storeId, language);
    const user = await this.usersRepository.findOne({
      where: {
        email: dto.email.toLowerCase(),
        isActive: true,
        role: UserRole.MERCHANT,
      },
    });

    if (!user) {
      throw new NotFoundException('Merchant staff user not found');
    }

    const existingStaff = await this.staffRepository.findOne({
      where: { storeId, userId: user.id },
    });

    if (existingStaff?.isActive) {
      throw new ConflictException('User is already active staff for this store');
    }

    const staff = existingStaff ?? this.staffRepository.create({ storeId, userId: user.id });
    staff.role = dto.role;
    staff.isActive = true;

    return this.staffRepository.save(staff);
  }

  async listStaff(
    actor: AuthenticatedUser,
    storeId: string,
    language: SupportedLanguage = 'en',
  ): Promise<StoreStaff[]> {
    await this.assertCanManageStaff(actor, storeId, language);

    return this.staffRepository.find({
      where: { storeId, isActive: true },
      relations: { user: true },
      order: { createdAt: 'DESC' },
    });
  }

  async updateStaffRole(
    actor: AuthenticatedUser,
    storeId: string,
    staffId: string,
    dto: UpdateStoreStaffRoleDto,
    language: SupportedLanguage = 'en',
  ): Promise<StoreStaff> {
    await this.assertCanManageStaff(actor, storeId, language);
    const staff = await this.getActiveStaff(storeId, staffId);
    staff.role = dto.role;

    return this.staffRepository.save(staff);
  }

  async removeStaff(
    actor: AuthenticatedUser,
    storeId: string,
    staffId: string,
    language: SupportedLanguage = 'en',
  ): Promise<{ success: true }> {
    await this.assertCanManageStaff(actor, storeId, language);
    const staff = await this.getActiveStaff(storeId, staffId);
    staff.isActive = false;
    await this.staffRepository.save(staff);

    return { success: true };
  }

  async listStoresForStaff(userId: string): Promise<MerchantStore[]> {
    const staffLinks = await this.staffRepository.find({
      where: { userId, isActive: true },
      relations: { store: true },
      order: { createdAt: 'DESC' },
    });

    return staffLinks.map((staffLink) => staffLink.store);
  }

  async listStaffRolesForUser(userId: string): Promise<Array<{ storeId: string; role: StoreStaffRole }>> {
    const staffLinks = await this.staffRepository.find({
      where: { userId, isActive: true },
      order: { createdAt: 'DESC' },
    });

    return staffLinks.map((staffLink) => ({
      storeId: staffLink.storeId,
      role: staffLink.role,
    }));
  }

  async assertCanAccessStore(
    user: AuthenticatedUser,
    storeId: string,
    allowedStaffRoles: StoreStaffRole[] = [StoreStaffRole.MANAGER, StoreStaffRole.CASHIER, StoreStaffRole.VIEWER],
    language: SupportedLanguage = 'en',
  ): Promise<void> {
    const store = await this.getStore(storeId, language);

    if ([UserRole.ADMIN, UserRole.SUPERADMIN].includes(user.role) || store.userId === user.id) {
      return;
    }

    const staff = await this.staffRepository.findOne({
      where: {
        storeId,
        userId: user.id,
        isActive: true,
      },
    });

    if (!staff || !allowedStaffRoles.includes(staff.role)) {
      throw new ForbiddenException('You do not have access to this store');
    }
  }

  private async assertCanManageStaff(
    actor: AuthenticatedUser,
    storeId: string,
    language: SupportedLanguage,
  ): Promise<void> {
    const store = await this.getStore(storeId, language);

    if ([UserRole.ADMIN, UserRole.SUPERADMIN].includes(actor.role) || store.userId === actor.id) {
      return;
    }

    throw new ForbiddenException('Only the store owner can manage staff');
  }

  private async getStore(storeId: string, language: SupportedLanguage): Promise<MerchantStore> {
    const store = await this.storesRepository.findOne({ where: { id: storeId } });

    if (!store) {
      throw new NotFoundException(this.i18n.translate('store.notFound', language));
    }

    return store;
  }

  private async getActiveStaff(storeId: string, staffId: string): Promise<StoreStaff> {
    const staff = await this.staffRepository.findOne({
      where: { id: staffId, storeId, isActive: true },
    });

    if (!staff) {
      throw new NotFoundException('Store staff member not found');
    }

    return staff;
  }
}
