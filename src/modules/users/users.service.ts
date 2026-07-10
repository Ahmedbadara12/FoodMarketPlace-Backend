import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { normalizePagination, toPaginatedResult } from '../../common/pagination/pagination.util';
import { CreateManagedUserDto } from './dto/create-managed-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { User, UserRole } from './entities/user.entity';

const MANAGED_USER_PASSWORD_HASH_ROUNDS = 12;

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phoneNumber?: string | null;
}

export interface UpdateUserInput {
  name?: string;
  email?: string;
  role?: UserRole;
  phoneNumber?: string | null;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async create(input: CreateUserInput): Promise<User> {
    const user = this.usersRepository.create({
      ...input,
      email: input.email.toLowerCase(),
      phoneNumber: input.phoneNumber ?? null,
    });

    return this.usersRepository.save(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('LOWER(user.email) = LOWER(:email)', { email })
      .andWhere('user.isActive = true')
      .getOne();
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id, isActive: true } });
  }

  async findByIdWithRefreshToken(id: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.refreshTokenHash')
      .where('user.id = :id', { id })
      .andWhere('user.isActive = true')
      .getOne();
  }

  async findByIdWithPassword(id: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id })
      .andWhere('user.isActive = true')
      .getOne();
  }

  async setRefreshTokenHash(id: string, refreshTokenHash: string | null): Promise<void> {
    await this.usersRepository.update(id, { refreshTokenHash });
  }

  async setPasswordResetToken(
    id: string,
    passwordResetTokenHash: string,
    passwordResetExpiresAt: Date,
  ): Promise<void> {
    await this.usersRepository.update(id, { passwordResetTokenHash, passwordResetExpiresAt });
  }

  async findByPasswordResetToken(): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordResetTokenHash')
      .addSelect('user.passwordResetExpiresAt')
      .where('user.passwordResetTokenHash IS NOT NULL')
      .andWhere('user.isActive = true')
      .getOne();
  }

  async updatePasswordAndClearReset(id: string, password: string): Promise<void> {
    await this.usersRepository.update(id, {
      password,
      refreshTokenHash: null,
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
    });
  }

  async listUsers(query: ListUsersQueryDto = {}): Promise<PaginatedResult<User>> {
    const { page, limit, skip } = normalizePagination(query);
    const where = this.buildListUsersWhere(query);
    const [items, totalItems] = await this.usersRepository.findAndCount({
      ...(where ? { where } : {}),
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return toPaginatedResult(items, totalItems, page, limit);
  }

  async createManagedUser(dto: CreateManagedUserDto): Promise<User> {
    const email = dto.email.toLowerCase();
    const existingUser = await this.usersRepository.findOne({ where: { email, isActive: true } });

    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const password = await bcrypt.hash(dto.password, MANAGED_USER_PASSWORD_HASH_ROUNDS);

    return this.create({
      name: dto.name,
      email,
      password,
      role: dto.role,
      phoneNumber: dto.phoneNumber ?? null,
    });
  }

  async getUser(id: string): Promise<User> {
    const user = await this.findById(id);

    if (!user || user.isActive === false) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateUser(id: string, input: UpdateUserInput): Promise<User> {
    const user = await this.getUser(id);

    if (input.email && input.email.toLowerCase() !== user.email.toLowerCase()) {
      const existingUser = await this.findByEmail(input.email);

      if (existingUser && existingUser.id !== id) {
        throw new ConflictException('Email is already registered');
      }

      user.email = input.email.toLowerCase();
    }

    Object.assign(user, {
      name: input.name ?? user.name,
      role: input.role ?? user.role,
      phoneNumber: input.phoneNumber === undefined ? user.phoneNumber : input.phoneNumber,
    });

    return this.usersRepository.save(user);
  }

  async deleteUser(id: string): Promise<{ success: true }> {
    const user = await this.getUser(id);
    Object.assign(user, {
      isActive: false,
      deletedAt: new Date(),
      refreshTokenHash: null,
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
    });
    await this.usersRepository.save(user);

    return { success: true };
  }

  private buildListUsersWhere(query: ListUsersQueryDto): FindOptionsWhere<User>[] | FindOptionsWhere<User> | undefined {
    const baseWhere = {
      isActive: true,
      ...(query.role ? { role: query.role } : {}),
    };
    const search = query.search?.trim();

    if (!search) {
      return baseWhere;
    }

    const pattern = `%${search}%`;

    return [
      { ...baseWhere, name: ILike(pattern) },
      { ...baseWhere, email: ILike(pattern) },
    ];
  }
}
