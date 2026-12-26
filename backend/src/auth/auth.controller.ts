import { Body, Controller, Delete, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsString, Matches, MaxLength } from 'class-validator';
import type { CookieOptions, Request, Response } from 'express';
import { AuthService, type Login, SESSION_DAYS } from './auth.service.js';
import { COOKIE, DEVICE_COOKIE, readCookie, sessionToken, UserGuard, type UserRequest } from './session.js';

class EmailDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;
}

class CodeDto extends EmailDto {
  @Matches(/^\d{6}$/)
  code!: string;
}

class GoogleDto {
  @IsString()
  @MaxLength(4096)
  credential!: string;
}

// Cookie illisible par JavaScript et non envoyé par les autres sites.
const cookie = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

const STRICT = { default: { limit: 6, ttl: 60_000 } };

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('me')
  async me(@Req() request: Request) {
    const user = await this.auth.userFor(sessionToken(request));
    return {
      user: user ? { email: user.email, admin: user.admin, newsletter: user.newsletter } : null,
      googleClientId: process.env.GOOGLE_CLIENT_ID || null,
    };
  }

  @Post('code')
  @HttpCode(204)
  @Throttle(STRICT)
  async code(@Body() body: EmailDto) {
    await this.auth.requestCode(body.email);
  }

  @Post('verify')
  @HttpCode(204)
  @Throttle(STRICT)
  async verify(@Body() body: CodeDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.open(response, await this.auth.verifyCode(body.email, body.code, readCookie(request, DEVICE_COOKIE)));
  }

  @Post('google')
  @HttpCode(204)
  @Throttle(STRICT)
  async google(@Body() body: GoogleDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.open(response, await this.auth.loginWithGoogle(body.credential, readCookie(request, DEVICE_COOKIE)));
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.auth.logout(sessionToken(request));
    response.clearCookie(COOKIE, cookie());
  }

  @Post('logout-all')
  @HttpCode(204)
  @UseGuards(UserGuard)
  async logoutAll(@Req() request: UserRequest, @Res({ passthrough: true }) response: Response) {
    await this.auth.logoutEverywhere(request.user);
    response.clearCookie(COOKIE, cookie());
  }

  @Delete('account')
  @HttpCode(204)
  @UseGuards(UserGuard)
  async remove(@Req() request: UserRequest, @Res({ passthrough: true }) response: Response) {
    await this.auth.deleteAccount(request.user);
    response.clearCookie(DEVICE_COOKIE, cookie());
    response.clearCookie(COOKIE, cookie());
  }

  private open(response: Response, { token, device }: Login) {
    response.cookie(COOKIE, token, { ...cookie(), maxAge: SESSION_DAYS * 86_400_000 });
    response.cookie(DEVICE_COOKIE, device, { ...cookie(), maxAge: 365 * 86_400_000 });
  }
}
