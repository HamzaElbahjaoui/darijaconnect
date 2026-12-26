import { BadRequestException, HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { randomBytes, randomInt } from 'node:crypto';
import { Database } from '../rag/database.js';
import { fingerprint } from './crypto.js';
import { MailService } from './mail.service.js';

export interface User {
  id: string;
  email: string;
  admin: boolean;
  newsletter: boolean;
}

export interface Login {
  token: string;
  // Marque ce navigateur comme connu de ce compte.
  device: string;
}

export const SESSION_DAYS = 30;
const MAX_ATTEMPTS = 5;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function isAdmin(email: string): boolean {
  return (process.env.ADMIN_EMAILS ?? '').split(',').map(normalizeEmail).filter(Boolean).includes(normalizeEmail(email));
}

@Injectable()
export class AuthService {
  private readonly google = new OAuth2Client();

  constructor(
    private readonly db: Database,
    private readonly mail: MailService,
  ) {}

  // Pas de mot de passe : un code à usage unique prouve que l'adresse appartient à la personne.
  async requestCode(address: string): Promise<void> {
    const email = normalizeEmail(address);
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const saved = await this.db.query(
      `INSERT INTO login_codes (email, code_hash, expires_at, sent_at, attempts)
       VALUES ($1, $2, now() + interval '10 minutes', now(), 0)
       ON CONFLICT (email) DO UPDATE
         SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, sent_at = now(), attempts = 0
         WHERE login_codes.sent_at < now() - interval '60 seconds'
       RETURNING email`,
      [email, fingerprint(`${email}:${code}`)],
    );
    if (!saved.length) throw new HttpException('Un code vient d’être envoyé. Attendez une minute.', 429);
    try {
      const known = await this.db.query('SELECT 1 FROM users WHERE email = $1', [email]);
      await this.mail.sendCode(email, code, !known.length);
    } catch (error) {
      await this.db.query('DELETE FROM login_codes WHERE email = $1', [email]);
      throw error;
    }
  }

  async verifyCode(address: string, code: string, device?: string): Promise<Login> {
    const email = normalizeEmail(address);
    // L'essai est compté avant la comparaison, en une seule requête : pas d'essais simultanés gratuits.
    const [row] = await this.db.query<{ code_hash: string }>(
      `UPDATE login_codes SET attempts = attempts + 1
        WHERE email = $1 AND expires_at > now() AND attempts < $2 RETURNING code_hash`,
      [email, MAX_ATTEMPTS],
    );
    if (!row || row.code_hash !== fingerprint(`${email}:${code}`)) {
      throw new UnauthorizedException('Code incorrect ou expiré.');
    }
    const used = await this.db.query('DELETE FROM login_codes WHERE email = $1 AND code_hash = $2 RETURNING email', [
      email,
      row.code_hash,
    ]);
    if (!used.length) throw new UnauthorizedException('Code déjà utilisé.');
    return this.openSession(email, device);
  }

  async loginWithGoogle(credential: string, device?: string): Promise<Login> {
    const audience = process.env.GOOGLE_CLIENT_ID;
    if (!audience) throw new BadRequestException('La connexion Google n’est pas configurée.');
    const payload = await this.google
      .verifyIdToken({ idToken: credential, audience })
      .then((ticket) => ticket.getPayload())
      .catch(() => undefined);
    if (!payload?.email || !payload.email_verified) throw new UnauthorizedException('Connexion Google refusée.');
    // Seul l'email est gardé : ni nom, ni photo.
    return this.openSession(normalizeEmail(payload.email), device);
  }

  private async openSession(email: string, knownDevice?: string): Promise<Login> {
    const [user] = await this.db.query<{ id: string; created: boolean }>(
      // xmax = 0 : la ligne vient d'être créée.
      'INSERT INTO users (email) VALUES ($1) ON CONFLICT (email) DO UPDATE SET email = excluded.email RETURNING id, xmax = 0 AS created',
      [email],
    );
    const token = randomBytes(32).toString('base64url');
    await this.db.query('DELETE FROM sessions WHERE expires_at < now()');
    await this.db.query(
      'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))',
      [fingerprint(token), user.id, SESSION_DAYS],
    );
    const device = fingerprint(`appareil:${user.id}`);
    if (user.created) this.mail.notify(email, 'welcome');
    else if (knownDevice !== device) this.mail.notify(email, 'security');
    return { token, device };
  }

  async userFor(token: string | undefined): Promise<User | undefined> {
    if (!token) return undefined;
    const [user] = await this.db.query<Omit<User, 'admin'>>(
      'SELECT u.id, u.email, u.newsletter FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()',
      [fingerprint(token)],
    );
    return user && { ...user, admin: isAdmin(user.email) };
  }

  async logout(token: string | undefined): Promise<void> {
    if (token) await this.db.query('DELETE FROM sessions WHERE token_hash = $1', [fingerprint(token)]);
  }

  async logoutEverywhere(user: User): Promise<void> {
    await this.db.query('DELETE FROM sessions WHERE user_id = $1', [user.id]);
  }

  // Sessions et conversations sont supprimées avec le compte (ON DELETE CASCADE).
  async deleteAccount(user: User): Promise<void> {
    await this.db.query('DELETE FROM login_codes WHERE email = $1', [user.email]);
    await this.db.query('DELETE FROM users WHERE id = $1', [user.id]);
    this.mail.notify(user.email, 'deleted');
  }
}
