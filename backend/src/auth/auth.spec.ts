import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { vi } from 'vitest';
import type { Database } from '../rag/database.js';
import { AuthService, isAdmin } from './auth.service.js';
import { decrypt, encrypt, fingerprint } from './crypto.js';
import type { MailService } from './mail.service.js';
import { renderHtml, renderText } from './mail.service.js';
import { AdminGuard, sessionToken } from './session.js';

beforeEach(() => {
  process.env.APP_SECRET = 'secret-de-test-assez-long-pour-les-cles';
  process.env.ADMIN_EMAILS = 'Chef@exemple.ma, autre@exemple.ma';
});

describe('chiffrement de l’historique', () => {
  it('se relit seulement avec le même propriétaire', () => {
    const sealed = encrypt('بغيت نجدد البطاقة', 'u1');
    expect(sealed).not.toContain('بغيت');
    expect(decrypt(sealed, 'u1')).toBe('بغيت نجدد البطاقة');
    expect(() => decrypt(sealed, 'u2')).toThrow();
  });
});

describe('administration', () => {
  const request = { headers: { cookie: 'dc_session=x' } };
  const context = { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
  const guard = (user?: object) => new AdminGuard({ userFor: async () => user } as unknown as AuthService);

  it('reconnaît les adresses autorisées sans tenir compte de la casse', () => {
    expect(isAdmin('chef@EXEMPLE.ma')).toBe(true);
    expect(isAdmin('intrus@exemple.ma')).toBe(false);
    process.env.ADMIN_EMAILS = '';
    expect(isAdmin('')).toBe(false);
  });

  it('refuse un visiteur et un compte ordinaire', async () => {
    await expect(guard().canActivate(context)).rejects.toThrow(UnauthorizedException);
    await expect(guard({ admin: false }).canActivate(context)).rejects.toThrow(ForbiddenException);
    await expect(guard({ admin: true }).canActivate(context)).resolves.toBe(true);
  });
});

describe('code de connexion', () => {
  it('refuse un code faux ou expiré', async () => {
    const query = vi.fn().mockResolvedValueOnce([{ code_hash: 'autre' }]).mockResolvedValueOnce([]);
    const auth = new AuthService({ query } as unknown as Database, {} as MailService);
    await expect(auth.verifyCode('a@b.ma', '000000')).rejects.toThrow(UnauthorizedException);
    await expect(auth.verifyCode('a@b.ma', '000000')).rejects.toThrow(UnauthorizedException);
  });
});

describe('emails de sécurité', () => {
  const login = async (created: boolean, device?: string) => {
    const code_hash = fingerprint('a@b.ma:123456');
    const query = vi.fn(async (sql: string) => {
      if (sql.startsWith('UPDATE login_codes')) return [{ code_hash }];
      if (sql.startsWith('INSERT INTO users')) return [{ id: 'u1', created }];
      return [{}];
    });
    const notify = vi.fn();
    const auth = new AuthService({ query } as unknown as Database, { notify } as unknown as MailService);
    return { result: await auth.verifyCode('a@b.ma', '123456', device), notify };
  };

  it('souhaite la bienvenue à un nouveau compte', async () => {
    expect((await login(true)).notify).toHaveBeenCalledExactlyOnceWith('a@b.ma', 'welcome');
  });

  it('alerte seulement pour un navigateur inconnu', async () => {
    const first = await login(false);
    expect(first.notify).toHaveBeenCalledExactlyOnceWith('a@b.ma', 'security');
    expect((await login(false, first.result.device)).notify).not.toHaveBeenCalled();
  });

  it('échappe le HTML et garde le lien de désabonnement', () => {
    const mail = { subject: 's', lines: ['<script>x</script>'], unsubscribePath: '/desabonnement?u=1&t=2' };
    expect(renderHtml(mail)).not.toContain('<script>');
    expect(renderHtml(mail)).toContain('/desabonnement?u=1&amp;t=2');
    expect(renderText(mail)).toContain('/desabonnement?u=1&t=2');
  });
});

describe('sessionToken', () => {
  it('trouve le cookie parmi d’autres', () => {
    expect(sessionToken({ headers: { cookie: 'a=1; dc_session=jeton; b=2' } })).toBe('jeton');
    expect(sessionToken({ headers: {} })).toBeUndefined();
  });
});
