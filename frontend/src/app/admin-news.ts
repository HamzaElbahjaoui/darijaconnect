import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';

interface Letter {
  subject: string;
  text: string;
  image?: string;
  buttonLabel?: string;
  buttonUrl?: string;
}

@Component({
  selector: 'app-admin-news',
  template: `
    <h2>Écrire aux abonnés</h2>
    @if (status(); as s) {
      <p>{{ s.subscribers }} abonné(s). Seules les personnes qui ont coché « Recevoir les nouveautés » reçoivent ce message, {{ s.max }} au maximum par envoi.</p>
      @if (!s.configured) {
        <p class="alert">L’envoi d’emails n’est pas configuré : renseignez SMTP_USER et SMTP_PASS sur le serveur.</p>
      }
    }
    <div class="cards">
      <form #form (submit)="$event.preventDefault(); preview(form)">
        <label>Titre, qui est aussi l’objet de l’email <input name="subject" required minlength="3" maxlength="120" dir="auto" /></label>
        <label>Message (une ligne vide sépare les paragraphes)
          <textarea name="text" rows="8" dir="auto" required minlength="10" maxlength="5000"></textarea>
        </label>
        <label>Image, PNG ou JPEG (facultatif) <input name="image" type="file" accept="image/png,image/jpeg" /></label>
        <label>Texte du bouton (facultatif) <input name="buttonLabel" minlength="2" maxlength="40" placeholder="Ouvrir DarijaConnect" /></label>
        <label>Lien du bouton (facultatif) <input name="buttonUrl" type="url" pattern="https://.*" maxlength="500" placeholder="https://…" /></label>
        <div class="links">
          <button type="submit" class="btn ghost" [disabled]="busy()">1. Voir l’aperçu</button>
          <button type="button" class="btn ghost" [disabled]="busy() || !status()?.configured" (click)="send(form, true)">2. M’envoyer un test</button>
          <button type="button" class="btn" [disabled]="busy() || !status()?.configured || !status()?.subscribers" (click)="send(form, false)">3. Envoyer aux abonnés</button>
        </div>
        @if (message()) {
          <p class="alert" [class.ok]="!failed()" role="status">{{ message() }}</p>
        }
      </form>
      @if (html(); as page) {
        <iframe title="Aperçu de l’email" sandbox="" [srcdoc]="page"></iframe>
      } @else {
        <p class="placeholder">L’aperçu de l’email s’affiche ici.</p>
      }
    </div>
  `,
})
export class AdminNews {
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly status = signal<{ subscribers: number; max: number; configured: boolean } | null>(null);
  protected readonly busy = signal(false);
  protected readonly message = signal('');
  protected readonly failed = signal(false);
  protected readonly html = signal<SafeHtml | null>(null);

  constructor() {
    this.http.get<{ subscribers: number; max: number; configured: boolean }>('/api/admin/newsletter').subscribe({
      next: (s) => this.status.set(s),
      error: () => this.say('Les abonnés n’ont pas pu être lus.', true),
    });
  }

  async preview(form: HTMLFormElement): Promise<void> {
    const letter = await this.read(form);
    if (!letter) return;
    this.busy.set(true);
    this.http.post<{ html: string }>('/api/admin/newsletter/preview', letter).subscribe({
      next: ({ html }) => {
        this.busy.set(false);
        this.message.set('');
        // Le texte est échappé par le serveur, et le cadre « sandbox » interdit tout script.
        this.html.set(this.sanitizer.bypassSecurityTrustHtml(html));
      },
      error: (e: HttpErrorResponse) => this.fail(e),
    });
  }

  async send(form: HTMLFormElement, test: boolean): Promise<void> {
    const letter = await this.read(form);
    if (!letter) return;
    if (!test && !confirm(`Envoyer ce message à ${this.status()?.subscribers} abonné(s) ? Un email envoyé ne peut pas être repris.`)) return;
    this.busy.set(true);
    this.say('Envoi en cours…');
    this.http.post<{ sent: number; failed: number }>('/api/admin/newsletter', { ...letter, test }).subscribe({
      next: ({ sent, failed }) => {
        this.busy.set(false);
        this.say(`${sent} message(s) envoyé(s)${failed ? `, ${failed} échec(s)` : ''}.`, !sent);
      },
      error: (e: HttpErrorResponse) => this.fail(e),
    });
  }

  private async read(form: HTMLFormElement): Promise<Letter | undefined> {
    if (!form.reportValidity()) return undefined;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? '').trim();
    const file = data.get('image') as File | null;
    try {
      return {
        subject: value('subject'),
        text: value('text'),
        image: file?.size ? await shrink(file) : undefined,
        buttonLabel: value('buttonLabel') || undefined,
        buttonUrl: value('buttonUrl') || undefined,
      };
    } catch {
      this.say('Cette image ne se lit pas. Choisissez un fichier PNG ou JPEG.', true);
      return undefined;
    }
  }

  private say(text: string, failed = false): void {
    this.message.set(text);
    this.failed.set(failed);
  }

  private fail(e: HttpErrorResponse): void {
    this.busy.set(false);
    const detail = e.error?.message;
    this.say(Array.isArray(detail) ? detail.join(' · ') : (detail ?? 'Le serveur ne répond pas.'), true);
  }
}

// Réduit l'image à la largeur utile d'un email : le message reste léger.
async function shrink(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const width = Math.min(1120, image.width);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round((image.height * width) / image.width);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
}
