import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthRateLimit, PasswordResetRateLimit } from '../../common/rate-limits/rate-limit.decorators';
import { ApiEnvelopeCreated, ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { AuditLogService } from '../audit/audit-log.service';
import { auditContextFromRequest } from '../audit/audit-request-context';
import { AuditLogAction, AuditLogResourceType } from '../audit/entities/audit-log.entity';
import { AuthService } from './auth.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { AuthenticatedUser } from './interfaces/authenticated-user.interface';
import { AuthClientResponse, AuthResponse } from './interfaces/auth-response.interface';

const REFRESH_TOKEN_COOKIE_NAME = 'refreshToken';

interface CookieRequest extends Request {
  cookies: {
    refreshToken?: string;
  };
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Post('register')
  @AuthRateLimit()
  @ApiOperation({ summary: 'Register a consumer or merchant user' })
  @ApiEnvelopeCreated()
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) response: Response): Promise<AuthClientResponse> {
    return this.toClientResponse(await this.authService.register(dto), response);
  }

  @Post('login')
  @AuthRateLimit()
  @ApiOperation({ summary: 'Login and receive a JWT access token' })
  @ApiEnvelopeCreated()
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthClientResponse> {
    const authResponse = await this.authService.login(dto);

    await this.auditLogService.record({
      actorUserId: authResponse.user.id,
      action: AuditLogAction.AUTH_LOGIN,
      resourceType: AuditLogResourceType.AUTH,
      resourceId: authResponse.user.id,
      metadata: { email: dto.email.toLowerCase() },
      ...auditContextFromRequest(request),
    });

    return this.toClientResponse(authResponse, response);
  }

  @Post('refresh')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Rotate refresh cookie and return a new access token' })
  @ApiEnvelopeCreated()
  @UseGuards(JwtAuthGuard)
  async refresh(
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: CookieRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthClientResponse> {
    return this.toClientResponse(
      await this.authService.refresh(user.id, request.cookies.refreshToken ?? ''),
      response,
    );
  }

  @Post('logout')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Clear refresh token cookie and revoke stored refresh token' })
  @ApiEnvelopeCreated()
  @UseGuards(JwtAuthGuard)
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ success: true }> {
    await this.authService.logout(user.id);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.AUTH_LOGOUT,
      resourceType: AuditLogResourceType.AUTH,
      resourceId: user.id,
      metadata: { email: user.email },
      ...auditContextFromRequest(request),
    });
    response.clearCookie(REFRESH_TOKEN_COOKIE_NAME, this.refreshCookieOptions());

    return { success: true };
  }

  @Post('logout-all')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke all refresh sessions for the authenticated user' })
  @ApiEnvelopeCreated()
  @UseGuards(JwtAuthGuard)
  async logoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ success: true }> {
    const result = await this.authService.logoutAll(user.id);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.AUTH_SESSIONS_REVOKED,
      resourceType: AuditLogResourceType.AUTH,
      resourceId: user.id,
      metadata: { email: user.email },
      ...auditContextFromRequest(request),
    });
    response.clearCookie(REFRESH_TOKEN_COOKIE_NAME, this.refreshCookieOptions());

    return result;
  }

  @Post('change-password')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change password after verifying the current password' })
  @ApiEnvelopeCreated()
  @UseGuards(JwtAuthGuard)
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
    @Req() request: Request,
  ): Promise<{ success: true }> {
    const result = await this.authService.changePassword(user.id, dto);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.AUTH_PASSWORD_CHANGED,
      resourceType: AuditLogResourceType.AUTH,
      resourceId: user.id,
      metadata: { email: user.email },
      ...auditContextFromRequest(request),
    });

    return result;
  }

  @Post('forgot-password')
  @PasswordResetRateLimit()
  @ApiOperation({ summary: 'Request a password reset notification without revealing account existence' })
  @ApiEnvelopeCreated()
  forgotPassword(@Body() dto: ForgotPasswordDto): Promise<{ success: true }> {
    return this.authService.requestPasswordReset(dto);
  }

  @Post('reset-password')
  @PasswordResetRateLimit()
  @ApiOperation({ summary: 'Reset password using a secure single-use reset token' })
  @ApiEnvelopeCreated()
  resetPassword(@Body() dto: ResetPasswordDto): Promise<{ success: true }> {
    return this.authService.resetPassword(dto);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Return the authenticated user profile for frontend routing' })
  @ApiEnvelopeOk()
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthenticatedUser): ReturnType<AuthService['me']> {
    return this.authService.me(user);
  }

  private toClientResponse(authResponse: AuthResponse, response: Response): AuthClientResponse {
    response.cookie(REFRESH_TOKEN_COOKIE_NAME, authResponse.refreshToken, this.refreshCookieOptions());

    return {
      accessToken: authResponse.accessToken,
      user: authResponse.user,
    };
  }

  private refreshCookieOptions() {
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/api/v1/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    };
  }
}
