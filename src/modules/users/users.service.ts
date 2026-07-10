import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';
import { PaginatedResult } from '../../common/pagination/paginated-result.interface';
import { normalizePagination, toPaginatedResult } from '../../common/pagination/pagination.util';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { User, UserRole } from './entities/user.entity';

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
      .getOne();
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async findByIdWithRefreshToken(id: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.refreshTokenHash')
      .where('user.id = :id', { id })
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

  async updateUser(id: string, input: UpdateUserInput): Promise<User> {
    const user = await this.findById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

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

  private buildListUsersWhere(query: ListUsersQueryDto): FindOptionsWhere<User>[] | FindOptionsWhere<User> | undefined {
    const roleWhere = query.role ? { role: query.role } : {};
    const search = query.search?.trim();

    if (!search) {
      return query.role ? roleWhere : undefined;
    }

    const pattern = `%${search}%`;

    return [
      { ...roleWhere, name: ILike(pattern) },
      { ...roleWhere, email: ILike(pattern) },
    ];
  }
}
