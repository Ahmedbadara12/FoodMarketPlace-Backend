import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { AuthenticatedUser } from './interfaces/authenticated-user.interface';
import { AuthClientResponse, AuthResponse } from './interfaces/auth-response.interface';

const REFRESH_TOKEN_COOKIE_NAME = 'refreshToken';

interface CookieRequest extends Request {
  cookies: {
    refreshToken?: string;
  };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) response: Response): Promise<AuthClientResponse> {
    return this.toClientResponse(await this.authService.register(dto), response);
  }

  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response): Promise<AuthClientResponse> {
    return this.toClientResponse(await this.authService.login(dto), response);
  }

  @Post('refresh')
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
  @UseGuards(JwtAuthGuard)
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ success: true }> {
    await this.authService.logout(user.id);
    response.clearCookie(REFRESH_TOKEN_COOKIE_NAME, this.refreshCookieOptions());

    return { success: true };
  }

  @Get('me')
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
      path: '/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    };
  }
}
