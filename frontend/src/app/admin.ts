import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';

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

// Page /admin : alimenter le corpus sans toucher au code.
@Component({
  selector: 'app-root',
  templateUrl: './admin.html',
  styleUrl: './admin.scss',
})
export class Admin {
  private readonly http = inject(HttpClient);

  protected readonly token = signal(sessionStorage.getItem('admin') ?? '');
  protected readonly connected = signal(false);
  protected readonly documents = signal<Document[]>([]);
  protected readonly topics = signal<{ id: string; nameFr: string }[]>([]);
  protected readonly mode = signal<Mode>('text');
  protected readonly busy = signal(false);
  protected readonly message = signal('');
  protected readonly failed = signal(false);
  protected readonly preview = signal('');

  constructor() {
    if (this.token()) this.load();
  }

  private headers() {
    return { headers: new HttpHeaders({ 'x-admin-token': this.token() }) };
  }

  login(password: string): void {
    this.token.set(password.trim());
    this.load();
  }

  load(): void {
    this.http
      .get<{ documents: Document[]; topics: { id: string; nameFr: string }[] }>('/api/admin/documents', this.headers())
      .subscribe({
        next: (res) => {
          sessionStorage.setItem('admin', this.token());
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
        this.headers(),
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

  remove(document: Document): void {
    if (!confirm(`Supprimer « ${document.title} » ?`)) return;
    this.http.delete(`/api/admin/documents/${document.id}`, this.headers()).subscribe({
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
