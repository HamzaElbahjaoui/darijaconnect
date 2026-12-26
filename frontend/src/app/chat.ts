import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, type OnDestroy, computed, effect, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { type Answer, Assistant } from './assistant';
import { Session } from './session';
import { hasArabic, toLatin } from './translit';
import { Brand, Icon } from './ui';
import { type Script, VoiceService } from './voice.service';

type Kind = 'sourced' | 'answer' | 'orientation';
type Level = 'faible' | 'moyen' | 'eleve';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  kind?: Kind;
  sources?: { title: string; url: string; date?: string }[];
  model?: string;
  latin?: boolean;
}

interface ChatResponse {
  answer: string;
  spoken?: string;
  question: string;
  masked: boolean;
  kind: Kind;
  sources: Message['sources'];
  model?: string;
  conversationId?: string;
}

interface Model {
  id: string;
  label: string;
  level: Level;
  recommended?: boolean;
}

interface Conversation {
  id: string;
  title: string;
  updated: string;
}

const LEVELS: { id: Level; label: string }[] = [
  { id: 'faible', label: 'Consommation faible (rapide)' },
  { id: 'moyen', label: 'Consommation moyenne' },
  { id: 'eleve', label: 'Consommation élevée (lent)' },
];

@Component({
  selector: 'app-chat',
  imports: [Assistant, Brand, Icon, RouterLink],
  templateUrl: './chat.html',
})
export class Chat implements OnDestroy {
  private readonly http = inject(HttpClient);
  private request?: Subscription;
  private readonly thread = viewChild<ElementRef<HTMLElement>>('thread');

  protected readonly session = inject(Session);
  protected readonly voice = inject(VoiceService);
  protected readonly examples = [
    'شنو خاصني باش نصاوب البطاقة الوطنية أول مرة؟',
    'chhal taman dyal carte navette casablanca rabat ?',
    'Comment renouveler mon permis de conduire ?',
  ];
  protected readonly messages = signal<Message[]>([]);
  protected readonly conversations = signal<Conversation[]>([]);
  protected readonly conversationId = signal<string | undefined>(undefined);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly menu = signal(false);
  protected readonly talking = signal(false);
  protected readonly models = signal<Model[]>([]);
  protected readonly model = signal('');
  protected readonly script = signal<Script>('arabic');
  protected readonly hasArabic = hasArabic;
  protected readonly groups = computed(() =>
    LEVELS.map((l) => ({ ...l, models: this.models().filter((m) => m.level === l.id) })).filter((g) => g.models.length),
  );

  constructor() {
    // Garde le dernier message et l'indicateur d'écriture visibles.
    effect(() => {
      this.messages();
      this.loading();
      const el = this.thread()?.nativeElement;
      if (el) setTimeout(() => (el.scrollTop = el.scrollHeight));
    });
    this.http.get<Model[]>('/api/models').subscribe({
      next: (models) => this.models.set(models),
      error: () => this.error.set('Le serveur ne répond pas. Réessayez dans un instant.'),
    });
    void this.session.ready.then(() => this.loadConversations());

    const question = history.state?.question;
    if (typeof question === 'string' && question) {
      // Effacée tout de suite : recharger la page ne doit pas la renvoyer.
      history.replaceState({ ...history.state, question: undefined }, '');
      this.send(question);
    }
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
    this.voice.stop();
    this.voice.silence();
  }

  // Une question de l'assistant vocal passe par la même discussion ; la réponse est écrite pour l'oral.
  protected readonly askAloud = (question: string) =>
    new Promise<Answer | undefined>((resolve) => this.send(question.slice(0, 1000), resolve));

  send(input: HTMLTextAreaElement | string, spoken?: (answer?: Answer) => void): void {
    const field = typeof input === 'string' ? undefined : input;
    const text = (typeof input === 'string' ? input : input.value).trim();
    if (!text || this.loading()) return spoken?.();
    this.voice.stop();

    const previous = this.messages()
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 4000) }));
    this.messages.update((list) => [...list, { role: 'user', text }]);
    this.loading.set(true);
    this.error.set('');
    this.notice.set('');
    // Le champ se vide dès l'envoi ; le texte revient si la requête échoue.
    if (field) field.value = '';

    this.request = this.http
      .post<ChatResponse>('/api/chat', {
        message: text,
        history: previous,
        model: this.model() || undefined,
        voice: spoken ? true : undefined,
        conversationId: this.conversationId(),
      })
      .subscribe({
        next: (res) => {
          // La version masquée remplace le texte saisi, à l'écran comme dans l'historique.
          this.messages.update((list) => [
            ...list.slice(0, -1),
            { role: 'user', text: res.question },
            { role: 'assistant', text: res.answer, kind: res.kind, sources: res.sources, model: res.model },
          ]);
          if (res.masked) this.notice.set('Un numéro sensible a été masqué avant l’envoi.');
          this.loading.set(false);
          if (res.conversationId) {
            this.conversationId.set(res.conversationId);
            this.loadConversations();
          }
          spoken?.({ text: res.answer, spoken: res.spoken ?? res.answer });
        },
        error: (err: HttpErrorResponse) => {
          this.messages.update((list) => list.slice(0, -1));
          if (field && !field.value) field.value = text;
          this.error.set(
            err.status === 429
              ? 'Trop de questions en peu de temps. Réessayez dans une minute.'
              : 'La réponse n’est pas arrivée. Renvoyez votre question.',
          );
          this.loading.set(false);
          spoken?.();
        },
      });
  }

  // Le texte dicté s'écrit en direct dans le champ, après ce qui y était déjà.
  record(input: HTMLTextAreaElement): void {
    this.error.set('');
    const before = input.value.trim();
    this.voice.toggle(this.script(), {
      text: (text) => {
        input.value = [before, text].filter(Boolean).join(' ').slice(0, 1000);
        input.scrollTop = input.scrollHeight;
      },
      fail: (message) => this.error.set(message),
    });
  }

  loadConversations(): void {
    if (!this.session.user()) return this.conversations.set([]);
    this.http.get<Conversation[]>('/api/conversations').subscribe({
      next: (list) => this.conversations.set(list),
      error: () => this.conversations.set([]),
    });
  }

  open(conversation: Conversation): void {
    this.newChat();
    this.request = this.http.get<Message[]>(`/api/conversations/${conversation.id}`).subscribe({
      next: (messages) => {
        this.messages.set(messages);
        this.conversationId.set(conversation.id);
      },
      error: () => this.error.set('Cette discussion ne s’ouvre pas.'),
    });
  }

  remove(conversation: Conversation): void {
    if (!confirm(`Supprimer « ${conversation.title} » ?`)) return;
    this.http.delete(`/api/conversations/${conversation.id}`).subscribe({
      next: () => {
        if (this.conversationId() === conversation.id) this.newChat();
        this.loadConversations();
      },
      error: () => this.error.set('La suppression a échoué.'),
    });
  }

  newChat(): void {
    this.request?.unsubscribe();
    this.voice.silence();
    this.messages.set([]);
    this.conversationId.set(undefined);
    this.loading.set(false);
    this.error.set('');
    this.notice.set('');
    this.menu.set(false);
  }

  modelName(id: string | undefined): string {
    return this.models().find((m) => m.id === id)?.label ?? '';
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
}
