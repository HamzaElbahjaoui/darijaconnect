import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Topbar } from './ui';

interface Document {
  id: number;
  url: string;
  title: string;
  organism: string;
  topic: string;
  method: 'auto' | 'document';
  date: string;
  passages: number;
}

type Mode = 'page' | 'text' | 'pdf';

// Page /admin : alimenter le corpus sans toucher au code. Réservée aux comptes de ADMIN_EMAILS.
@Component({
  selector: 'app-admin',
  imports: [Topbar],
  templateUrl: './admin.html',
})
export class Admin {
  private readonly http = inject(HttpClient);

  protected readonly connected = signal(false);
  protected readonly documents = signal<Document[]>([]);
  protected readonly topics = signal<{ id: string; nameFr: string }[]>([]);
  protected readonly mode = signal<Mode>('text');
  protected readonly busy = signal(false);
  protected readonly message = signal('');
  protected readonly failed = signal(false);
  protected readonly preview = signal('');

  protected readonly news = signal<{ subscribers: number; max: number; configured: boolean } | null>(null);
  protected readonly newsMessage = signal('');

  constructor() {
    this.load();
    this.http.get<{ subscribers: number; max: number; configured: boolean }>('/api/admin/newsletter').subscribe({
      next: (news) => this.news.set(news),
      error: () => this.newsMessage.set('Les abonnés n’ont pas pu être lus.'),
    });
  }

  load(): void {
    this.http
      .get<{ documents: Document[]; topics: { id: string; nameFr: string }[] }>('/api/admin/documents')
      .subscribe({
        next: (res) => {
          this.connected.set(true);
          this.documents.set(res.documents);
          this.topics.set(res.topics);
        },
        error: (err: HttpErrorResponse) => this.report(err),
      });
  }

  async add(form: HTMLFormElement): Promise<void> {
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? '').trim();
    const file = data.get('pdf') as File | null;
    if (this.mode() === 'text' && !value('text')) return this.say('Saisissez le texte de la fiche.', true);
    if (this.mode() === 'pdf' && !file?.size) return this.say('Choisissez un fichier PDF.', true);
    if (file && file.size > 8_000_000) return this.say('PDF trop lourd (8 Mo au maximum).', true);

    this.busy.set(true);
    this.say('Lecture et indexation en cours…');
    this.preview.set('');
    this.http
      .post<{ passages: number; unchanged: boolean; preview: string }>(
        '/api/admin/documents',
        {
          url: value('url'),
          topic: value('topic'),
          organism: value('organism'),
          title: value('title') || undefined,
          text: this.mode() === 'text' ? value('text') : undefined,
          pdf: this.mode() === 'pdf' ? await toBase64(file!) : undefined,
        },
      )
      .subscribe({
        next: (res) => {
          this.busy.set(false);
          this.say(res.unchanged ? 'Ce contenu était déjà enregistré.' : `Ajouté : ${res.passages} passage(s).`);
          this.preview.set(res.preview);
          form.reset();
          this.load();
        },
        error: (err: HttpErrorResponse) => {
          this.busy.set(false);
          this.report(err);
        },
      });
  }

  sendNews(form: HTMLFormElement, test: boolean): void {
    if (!form.reportValidity()) return;
    const count = this.news()?.subscribers ?? 0;
    if (!test && !confirm(`Envoyer ce message à ${count} abonné(s) ?`)) return;
    const data = new FormData(form);
    this.busy.set(true);
    this.newsMessage.set('Envoi en cours…');
    this.http
      .post<{ sent: number; failed: number }>('/api/admin/newsletter', {
        subject: String(data.get('subject')).trim(),
        text: String(data.get('body')).trim(),
        test,
      })
      .subscribe({
        next: ({ sent, failed }) => {
          this.busy.set(false);
          this.newsMessage.set(`${sent} message(s) envoyé(s)${failed ? `, ${failed} échec(s)` : ''}.`);
        },
        error: (err: HttpErrorResponse) => {
          this.busy.set(false);
          const detail = err.error?.message;
          this.newsMessage.set(Array.isArray(detail) ? detail.join(' · ') : (detail ?? 'Le serveur ne répond pas.'));
        },
      });
  }

  remove(document: Document): void {
    if (!confirm(`Supprimer « ${document.title} » ?`)) return;
    this.http.delete(`/api/admin/documents/${document.id}`).subscribe({
      next: () => this.load(),
      error: (err: HttpErrorResponse) => this.report(err),
    });
  }

  private say(text: string, failed = false): void {
    this.message.set(text);
    this.failed.set(failed);
  }

  private report(err: HttpErrorResponse): void {
    const detail = err.error?.message;
    this.say(Array.isArray(detail) ? detail.join(' · ') : (detail ?? 'Le serveur ne répond pas.'), true);
  }
}

function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
