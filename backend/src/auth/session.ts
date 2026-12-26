import { type CanActivate, type ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService, type User } from './auth.service.js';

export const COOKIE = 'dc_session';

export const DEVICE_COOKIE = 'dc_appareil';

export const sessionToken = (request: Pick<Request, 'headers'>) => readCookie(request, COOKIE);

export function readCookie(request: Pick<Request, 'headers'>, wanted: string): string | undefined {
  return request.headers.cookie
    ?.split(';')
    .map((c) => c.trim().split('='))
    .find(([name]) => name === wanted)?.[1];
}

export type UserRequest = Request & { user: User };

@Injectable()
export class UserGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<UserRequest>();
    const user = await this.auth.userFor(sessionToken(request));
    if (!user) throw new UnauthorizedException('Connectez-vous d’abord.');
    request.user = user;
    return true;
  }
}

// Administration : propriétaire (ADMIN_EMAILS) ou personne qu'il a ajoutée.
@Injectable()
export class AdminGuard extends UserGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);
    if (!context.switchToHttp().getRequest<UserRequest>().user.admin) {
      throw new ForbiddenException('Ce compte n’est pas administrateur.');
    }
    return true;
  }
}

// Gestion des administrateurs : propriétaire seulement.
@Injectable()
export class OwnerGuard extends UserGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);
    if (!context.switchToHttp().getRequest<UserRequest>().user.owner) {
      throw new ForbiddenException('Seul le propriétaire gère les administrateurs.');
    }
    return true;
  }
}
