import { CanActivate, ExecutionContext, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (value: string) => createHash('sha256').update(value).digest();

// Un seul mot de passe d'équipe (ADMIN_TOKEN). Sans lui, l'administration est désactivée.
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env.ADMIN_TOKEN;
    if (!expected || expected.length < 12) {
      throw new ServiceUnavailableException('Administration désactivée : définissez ADMIN_TOKEN (12 caractères au moins).');
    }
    const given = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>().headers['x-admin-token'];
    if (!timingSafeEqual(digest(given ?? ''), digest(expected))) throw new UnauthorizedException('Mot de passe incorrect.');
    return true;
  }
}
