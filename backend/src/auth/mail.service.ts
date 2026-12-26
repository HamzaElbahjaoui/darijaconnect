import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';

export interface Mail {
  subject: string;
  // Un paragraphe par élément, en texte brut.
  lines: string[];
  code?: string;
  button?: { label: string; path: string };
  unsubscribePath?: string;
}

const site = () => (process.env.FRONTEND_URL ?? 'http://localhost:4200').replace(/\/$/, '');

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function renderText(mail: Mail): string {
  return [
    ...(mail.code ? [mail.code] : []),
    ...mail.lines,
    ...(mail.button ? [`${mail.button.label} : ${site()}${mail.button.path}`] : []),
    '--\nDarijaConnect, prototype académique sans lien avec une administration.',
    ...(mail.unsubscribePath ? [`Se désabonner : ${site()}${mail.unsubscribePath}`] : []),
  ].join('\n\n');
}

export function renderHtml(mail: Mail): string {
  const p = (text: string) =>
    `<p dir="auto" style="margin:0 0 16px;line-height:1.6">${escape(text).replace(/\n/g, '<br>')}</p>`;
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#fbfaf6;font-family:Arial,sans-serif;color:#14231d">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-top:6px solid #e0a030">
<tr><td style="background:#0d5c46;color:#ffffff;padding:18px 24px;font-size:20px;font-weight:bold">DarijaConnect</td></tr>
<tr><td style="padding:24px;font-size:16px">
${mail.code ? `<p style="margin:0 0 16px;font-size:32px;font-weight:bold;letter-spacing:6px;color:#0d5c46">${escape(mail.code)}</p>` : ''}
${mail.lines.map(p).join('\n')}
${mail.button ? `<p style="margin:24px 0 8px"><a href="${escape(site() + mail.button.path)}" style="background:#0d5c46;color:#ffffff;padding:12px 20px;text-decoration:none;border-radius:8px;display:inline-block">${escape(mail.button.label)}</a></p>` : ''}
</td></tr>
<tr><td style="padding:16px 24px;font-size:12px;color:#5b6a63;border-top:1px solid #dfe6e2">Prototype académique, sans lien avec une administration.
${mail.unsubscribePath ? `<br><a href="${escape(site() + mail.unsubscribePath)}" style="color:#5b6a63">Se désabonner des nouvelles</a>` : ''}</td></tr>
</table></td></tr></table></body></html>`;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter?: Transporter;

  get configured(): boolean {
    return !!(process.env.SMTP_USER && process.env.SMTP_PASS);
  }

  async send(to: string, mail: Mail): Promise<void> {
    const port = Number(process.env.SMTP_PORT ?? 465);
    this.transporter ??= nodemailer.createTransport({
      host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
      port,
      secure: port === 465,
      // Google affiche le mot de passe d'application avec des espaces.
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS?.replace(/\s/g, '') },
      connectionTimeout: 10_000,
    });
    await this.transporter.sendMail({
      from: `DarijaConnect <${process.env.SMTP_FROM ?? process.env.SMTP_USER}>`,
      to,
      subject: mail.subject,
      text: renderText(mail),
      html: renderHtml(mail),
    });
  }

  // `fresh` : l'adresse n'a pas encore de compte, le code l'active.
  async sendCode(email: string, code: string, fresh: boolean): Promise<void> {
    if (!this.configured) {
      // En développement seulement : le code s'affiche dans le terminal du serveur.
      if (process.env.NODE_ENV === 'production') {
        throw new ServiceUnavailableException('La connexion par email n’est pas encore configurée.');
      }
      this.logger.warn(`SMTP non configuré. Code de connexion (développement) : ${code}`);
      return;
    }
    try {
      await this.send(email, {
        subject: fresh ? `${code} : activez votre compte DarijaConnect` : `${code} : votre code de connexion`,
        code,
        lines: [
          fresh
            ? 'Entrez ce code sur DarijaConnect pour confirmer votre adresse et activer votre compte.'
            : 'Entrez ce code sur DarijaConnect pour vous connecter.',
          'Il est valable 10 minutes et ne sert qu’une fois. Ne le donnez à personne.',
          fresh ? 'دخل هاد الكود باش تفعّل الحساب ديالك.' : 'دخل هاد الكود باش تدخل للحساب ديالك.',
          'Si vous n’avez rien demandé, ignorez ce message : sans le code, personne ne peut entrer.',
        ],
      });
    } catch (error) {
      this.logger.warn(`Envoi du code impossible : ${(error as Error).message}`);
      throw new ServiceUnavailableException('L’email n’a pas pu être envoyé. Réessayez plus tard.');
    }
  }

  // Emails d'information : un échec ne doit jamais bloquer la connexion.
  notify(email: string, kind: 'welcome' | 'security' | 'deleted'): void {
    if (!this.configured) return;
    this.send(email, NOTICES[kind]()).catch((error: Error) => this.logger.warn(`Email ${kind} non envoyé : ${error.message}`));
  }
}

const NOTICES: Record<'welcome' | 'security' | 'deleted', () => Mail> = {
  welcome: () => ({
    subject: 'Votre compte DarijaConnect est activé',
    lines: [
      'Votre adresse est confirmée et votre compte est actif. مرحبا بيك!',
      'Vos discussions sont maintenant gardées, chiffrées, et visibles depuis votre compte seulement.',
      'N’écrivez jamais de numéro de CIN ni d’information personnelle dans le chat.',
    ],
    button: { label: 'Ouvrir le chat', path: '/chat' },
  }),
  security: () => ({
    subject: 'Nouvelle connexion à votre compte DarijaConnect',
    lines: [
      `Votre compte vient d’être ouvert depuis un nouveau navigateur, le ${new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Casablanca', dateStyle: 'long', timeStyle: 'short' })} (heure du Maroc).`,
      'Si c’est vous, vous n’avez rien à faire.',
      'Sinon, ouvrez votre compte, choisissez « Déconnecter tous les appareils », puis sécurisez votre boîte email.',
    ],
    button: { label: 'Vérifier mon compte', path: '/connexion' },
  }),
  deleted: () => ({
    subject: 'Votre compte DarijaConnect est supprimé',
    lines: [
      'Votre compte et vos discussions ont été supprimés, comme demandé.',
      'Si ce n’était pas vous, sécurisez votre boîte email : la suppression demande d’être connecté.',
    ],
  }),
};
