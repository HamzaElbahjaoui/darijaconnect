import { BadRequestException, Body, Controller, Get, HttpCode, Logger, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsBase64, IsBoolean, IsOptional, IsString, IsUrl, IsUUID, Length, Matches, MaxLength } from 'class-validator';
import { timingSafeEqual } from 'node:crypto';
import { fingerprint } from '../auth/crypto.js';
import { type Mail, MailService, renderHtml } from '../auth/mail.service.js';
import type { MailLang } from '../auth/mail-texts.js';
import { AdminGuard, UserGuard, type UserRequest } from '../auth/session.js';
import { Database } from '../rag/database.js';

// Gmail limite les envois par jour : on garde de la place pour les codes de connexion.
export const MAX_RECIPIENTS = 80;

class SubscriptionDto {
  @IsBoolean()
  subscribed!: boolean;
}

class UnsubscribeDto {
  @IsUUID()
  u!: string;

  @Matches(/^[0-9a-f]{64}$/)
  t!: string;
}

class NewsletterDto {
  @IsString()
  @Length(3, 120)
  @Matches(/^[^\r\n]+$/)
  subject!: string;

  @IsString()
  @Length(10, 5000)
  text!: string;

  // Image d'illustration (PNG ou JPEG), jointe au message : elle s'affiche sans site d'images externe.
  @IsOptional()
  @IsBase64()
  @MaxLength(2_800_000)
  image?: string;

  @IsOptional()
  @IsString()
  @Length(2, 40)
  buttonLabel?: string;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(500)
  buttonUrl?: string;
}

class SendDto extends NewsletterDto {
  // Vrai : envoi à l'administrateur seulement.
  @IsBoolean()
  test!: boolean;
}

export function compose(body: NewsletterDto): Mail {
  const data = body.image ? Buffer.from(body.image, 'base64') : undefined;
  const type = data && (data.readUInt32BE(0) === 0x89504e47 ? 'image/png' : data.readUInt16BE(0) === 0xffd8 ? 'image/jpeg' : undefined);
  if (data && !type) throw new BadRequestException('Image non reconnue : choisissez un fichier PNG ou JPEG.');
  return {
    subject: body.subject,
    title: body.subject,
    lines: body.text.trim().split(/\n{2,}/),
    picture: data && { data, type: type! },
    button: { label: body.buttonLabel || 'Ouvrir DarijaConnect', path: '/', url: body.buttonUrl },
  };
}

// Lien de désabonnement signé : il marche sans connexion et ne sert qu'à cela.
export const unsubscribeToken = (userId: string) => fingerprint(`desabonnement:${userId}`);
const unsubscribePath = (userId: string) => `/desabonnement?u=${userId}&t=${unsubscribeToken(userId)}`;

@Controller()
export class NewsletterController {
  private readonly logger = new Logger(NewsletterController.name);
  private sending = false;

  constructor(
    private readonly db: Database,
    private readonly mail: MailService,
  ) {}

  @Put('newsletter')
  @HttpCode(204)
  @UseGuards(UserGuard)
  async subscribe(@Body() body: SubscriptionDto, @Req() request: UserRequest) {
    await this.db.query('UPDATE users SET newsletter = $2 WHERE id = $1', [request.user.id, body.subscribed]);
  }

  @Post('newsletter/unsubscribe')
  @HttpCode(204)
  async unsubscribe(@Query() { u, t }: UnsubscribeDto) {
    if (!timingSafeEqual(Buffer.from(t), Buffer.from(unsubscribeToken(u)))) throw new BadRequestException('Lien invalide.');
    await this.db.query('UPDATE users SET newsletter = false WHERE id = $1', [u]);
  }

  @Get('admin/newsletter')
  @UseGuards(AdminGuard)
  async status() {
    const [{ count }] = await this.db.query<{ count: number }>('SELECT count(*)::int AS count FROM users WHERE newsletter');
    return { subscribers: count, max: MAX_RECIPIENTS, configured: this.mail.configured };
  }

  // Aperçu fidèle : le même HTML que l'email, avec les images intégrées.
  @Post('admin/newsletter/preview')
  @HttpCode(200)
  @UseGuards(AdminGuard)
  preview(@Body() body: NewsletterDto) {
    return { html: renderHtml({ ...compose(body), unsubscribePath: '/desabonnement' }, true) };
  }

  @Post('admin/newsletter')
  @HttpCode(200)
  @UseGuards(AdminGuard)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  async send(@Body() body: SendDto, @Req() request: UserRequest) {
    if (!this.mail.configured) throw new BadRequestException('L’envoi d’emails n’est pas configuré (SMTP_USER et SMTP_PASS).');
    const mail = compose(body);
    if (this.sending) throw new BadRequestException('Un envoi est déjà en cours.');
    this.sending = true;
    try {
      const recipients = body.test
        ? [{ id: request.user.id, email: request.user.email, lang: request.user.lang }]
        : await this.db.query<{ id: string; email: string; lang: MailLang }>('SELECT id, email, lang FROM users WHERE newsletter ORDER BY created_at');
      if (recipients.length > MAX_RECIPIENTS) {
        throw new BadRequestException(`Plus de ${MAX_RECIPIENTS} abonnés : il faut un service d’envoi dédié.`);
      }
      let sent = 0;
      // Un message par personne : aucune adresse n'est visible par les autres.
      for (const { id, email, lang } of recipients) {
        try {
          await this.mail.send(email, {
            ...mail,
            lang,
            subject: body.test ? `[Test] ${body.subject}` : body.subject,
            unsubscribePath: unsubscribePath(id),
          });
          sent++;
        } catch (error) {
          this.logger.warn(`Nouvelle non envoyée : ${(error as Error).message}`);
        }
      }
      return { sent, failed: recipients.length - sent };
    } finally {
      this.sending = false;
    }
  }
}
