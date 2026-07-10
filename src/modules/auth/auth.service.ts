import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { AuthResponse } from './interfaces/auth-response.interface';
import { AuthenticatedUser, JwtPayload } from './interfaces/authenticated-user.interface';
import { StoreStaffService } from '../merchant-stores/store-staff.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RbacAccessService } from '../rbac/rbac-access.service';
import { User, UserRole } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';

const PASSWORD_HASH_ROUNDS = 12;
const REFRESH_TOKEN_HASH_ROUNDS = 12;
const PASSWORD_RESET_HASH_ROUNDS = 12;
const PASSWORD_RESET_EXPIRY_MINUTES = 30;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly notificationsService: NotificationsService,
    private readonly rbacAccessService?: RbacAccessService,
    private readonly storeStaffService?: StoreStaffService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    if ([UserRole.ADMIN, UserRole.SUPERADMIN].includes(dto.role)) {
      throw new BadRequestException('Privileged roles cannot register publicly');
    }

    const normalizedEmail = dto.email.toLowerCase();
    const existingUser = await this.usersService.findByEmail(normalizedEmail);

    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const hashedPassword = await bcrypt.hash(dto.password, PASSWORD_HASH_ROUNDS);
    const user = await this.usersService.create({
      name: dto.name,
      email: normalizedEmail,
      password: hashedPassword,
      role: dto.role,
      phoneNumber: dto.phoneNumber ?? null,
    });

    return this.toAuthResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user || user.isActive === false) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.password);

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.toAuthResponse(user);
  }

  async refresh(userId: string, refreshToken: string): Promise<AuthResponse> {
    const user = await this.usersService.findByIdWithRefreshToken(userId);

    if (!user || user.isActive === false || !user.refreshTokenHash) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenMatches = await bcrypt.compare(refreshToken, user.refreshTokenHash);

    if (!tokenMatches) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return this.toAuthResponse(user);
  }

  async logout(userId: string): Promise<void> {
    await this.usersService.setRefreshTokenHash(userId, null);
  }

  async logoutAll(userId: string): Promise<{ success: true }> {
    await this.usersService.setRefreshTokenHash(userId, null);

    return { success: true };
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<{ success: true }> {
    const user = await this.usersService.findByIdWithPassword(userId);

    if (!user || user.isActive === false) {
      throw new UnauthorizedException('Invalid user session');
    }

    const currentPasswordMatches = await bcrypt.compare(dto.currentPassword, user.password);

    if (!currentPasswordMatches) {
      throw new BadRequestException('Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, PASSWORD_HASH_ROUNDS);
    await this.usersService.updatePasswordAndClearReset(userId, passwordHash);

    return { success: true };
  }

  async requestPasswordReset(emailOrDto: string | ForgotPasswordDto): Promise<{ success: true }> {
    const email = typeof emailOrDto === 'string' ? emailOrDto : emailOrDto.email;
    const user = await this.usersService.findByEmail(email.toLowerCase());

    if (!user) {
      return { success: true };
    }

    const resetToken = randomBytes(32).toString('base64url');
    const resetTokenHash = await bcrypt.hash(resetToken, PASSWORD_RESET_HASH_ROUNDS);
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_EXPIRY_MINUTES * 60 * 1000);

    await this.usersService.setPasswordResetToken(user.id, resetTokenHash, expiresAt);
    await this.notificationsService.sendPasswordReset(await this.toPublicUser(user), resetToken);

    return { success: true };
  }

  async resetPassword(
    tokenOrDto: string | ResetPasswordDto,
    newPassword?: string,
    now = new Date(),
  ): Promise<{ success: true }> {
    const token = typeof tokenOrDto === 'string' ? tokenOrDto : tokenOrDto.token;
    const password = typeof tokenOrDto === 'string' ? newPassword : tokenOrDto.password;

    if (!password) {
      throw new BadRequestException('Invalid reset token');
    }

    const user = await this.usersService.findByPasswordResetToken();

    if (!user?.passwordResetTokenHash || !user.passwordResetExpiresAt) {
      throw new BadRequestException('Invalid reset token');
    }

    if (user.passwordResetExpiresAt <= now) {
      throw new BadRequestException('Invalid reset token');
    }

    const tokenMatches = await bcrypt.compare(token, user.passwordResetTokenHash);

    if (!tokenMatches) {
      throw new BadRequestException('Invalid reset token');
    }

    const passwordHash = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);

    await this.usersService.updatePasswordAndClearReset(user.id, passwordHash);

    return { success: true };
  }

  async me(currentUser: AuthenticatedUser): Promise<AuthResponse['user']> {
    const user = await this.usersService.findById(currentUser.id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.toPublicUser(user);
  }

  private async toAuthResponse(user: User): Promise<AuthResponse> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload),
      this.jwtService.signAsync(payload, { expiresIn: '7d' }),
    ]);
    const refreshTokenHash = await bcrypt.hash(refreshToken, REFRESH_TOKEN_HASH_ROUNDS);

    await this.usersService.setRefreshTokenHash(user.id, refreshTokenHash);

    return {
      accessToken,
      refreshToken,
      user: await this.toPublicUser(user),
    };
  }

  private async toPublicUser(user: User): Promise<AuthResponse['user']> {
    const [permissions, storeStaffRoles] = await Promise.all([
      this.rbacAccessService?.getUserPermissionKeys(user.id) ?? [],
      this.storeStaffService?.listStaffRolesForUser(user.id) ?? [],
    ]);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phoneNumber: user.phoneNumber,
      permissions,
      storeStaffRoles,
    };
  }
}
