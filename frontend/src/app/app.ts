import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { hasArabic, toLatin } from './translit';
import { type Script, VoiceService } from './voice.service';

type Kind = 'sourced' | 'answer' | 'orientation';

interface Source {
  title: string;
  url: string;
  date?: string;
}

interface Message {
  role: 'user' | 'assistant';
  text: string;
  kind?: Kind;
  model?: string;
  sources?: Source[];
  latin?: boolean;
}

interface ChatResponse {
  answer: string;
  question: string;
  masked: boolean;
  kind: Kind;
  model?: string;
  sources: Source[];
}

interface Service {
  id: string;
  nameFr: string;
  nameAr: string;
}

// Une question d'exemple par service couvert, dans des langues différentes.
const EXAMPLES: Record<string, string> = {
  cin: 'شنو خاصني باش نجدد البطاقة الوطنية؟',
  cnss: 'Comment déclarer un salarié à la CNSS ?',
  transport: 'fin nchri tiki dyal tran?',
};

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly http = inject(HttpClient);
  private request?: Subscription;
  private readonly thread = viewChild<ElementRef<HTMLElement>>('thread');

  protected readonly examples = EXAMPLES;
  protected readonly covered = signal<Service[]>([]);
  protected readonly orientation = signal<Service[]>([]);
  protected readonly messages = signal<Message[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly hasArabic = hasArabic;
  protected readonly voice = inject(VoiceService);
  protected readonly models = signal<{ id: string; label: string; provider: string }[]>([]);
  protected readonly model = signal('');
  // Écriture de la transcription vocale : lettres arabes ou latines.
  protected readonly script = signal<Script>('arabic');

  constructor() {
    // Garde le dernier message et l'indicateur d'écriture visibles.
    effect(() => {
      this.messages();
      this.loading();
      const el = this.thread()?.nativeElement;
      if (el) setTimeout(() => (el.scrollTop = el.scrollHeight));
    });

    this.http.get<{ id: string; label: string; provider: string }[]>('/api/models').subscribe({
      next: (models) => this.models.set(models),
      error: () => this.models.set([]),
    });

    this.http.get<{ covered: Service[]; orientation: Service[] }>('/api/services').subscribe({
      next: (res) => {
        this.covered.set(res.covered);
        this.orientation.set(res.orientation);
      },
      error: () => this.error.set('Le serveur ne répond pas. Vérifiez qu’il est lancé.'),
    });
  }

  send(input: HTMLTextAreaElement | string): void {
    const text = (typeof input === 'string' ? input : input.value).trim();
    if (!text || this.loading()) return;

    const history = this.messages()
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 4000) }));
    this.messages.update((list) => [...list, { role: 'user', text }]);
    this.loading.set(true);
    // Le champ se vide dès l'envoi ; le texte revient si la requête échoue.
    if (typeof input !== 'string') input.value = '';
    this.error.set('');
    this.notice.set('');

    this.request = this.http.post<ChatResponse>('/api/chat', { message: text, history, model: this.model() || undefined }).subscribe({
      next: (res) => {
        // La version masquée remplace le texte saisi, à l'écran comme dans l'historique.
        this.messages.update((list) => [
          ...list.slice(0, -1),
          { role: 'user', text: res.question },
          {
            role: 'assistant',
            text: res.answer,
            kind: res.kind,
            sources: res.sources ?? [],
            model: res.model?.split(':').slice(1).join(':'),
          },
        ]);
        if (res.masked) this.notice.set('Un numéro sensible a été masqué avant l’envoi au modèle.');
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.messages.update((list) => list.slice(0, -1));
        if (typeof input !== 'string' && !input.value) input.value = text;
        this.error.set(
          err.status === 429
            ? 'Trop de requêtes. Réessayez dans une minute.'
            : 'Impossible d’obtenir une réponse. Réessayez.',
        );
        this.loading.set(false);
      },
    });
  }

  // Le texte transcrit va dans le champ : l'utilisateur le corrige avant d'envoyer.
  record(input: HTMLTextAreaElement): void {
    this.error.set('');
    this.voice.toggle(
      this.script(),
      (text) => {
        input.value = [input.value.trim(), text].filter(Boolean).join(' ').slice(0, 1000);
        input.focus();
      },
      (message) => this.error.set(message),
    );
  }

  ask(service: Service): void {
    this.send(this.examples[service.id] ?? `Comment faire pour : ${service.nameFr} ?`);
  }

  shown(message: Message): string {
    return message.latin ? toLatin(message.text) : message.text;
  }

  toggleLatin(index: number): void {
    this.messages.update((list) => list.map((m, i) => (i === index ? { ...m, latin: !m.latin } : m)));
  }

  onEnter(event: Event, input: HTMLTextAreaElement): void {
    if ((event as KeyboardEvent).shiftKey) return;
    event.preventDefault();
    this.send(input);
  }

  newChat(): void {
    this.request?.unsubscribe();
    globalThis.speechSynthesis?.cancel();
    this.voice.speaking.set('');
    this.messages.set([]);
    this.loading.set(false);
    this.error.set('');
    this.notice.set('');
  }
}
