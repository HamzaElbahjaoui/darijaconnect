import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, Injectable, effect, inject, signal } from '@angular/core';
import { retry, timer } from 'rxjs';
import { Conversation, type Message } from './conversation';
import { I18n } from './i18n';
import { hasArabic, toLatin } from './translit';
import { Icon } from './ui';
import { VoiceService } from './voice.service';

export interface Model {
  id: string;
  label: string;
  level: 'faible' | 'moyen' | 'eleve';
  recommended?: boolean;
}

@Injectable({ providedIn: 'root' })
export class Models {
  readonly list = signal<Model[]>([]);
  readonly failed = signal(false);

  constructor() {
    inject(HttpClient)
      .get<Model[]>('/api/models')
      // Le message d'erreur s'affiche tout de suite, et disparaît si le serveur se réveille.
      .pipe(retry({ count: 20, delay: () => (this.failed.set(true), timer(3_000)) }))
      .subscribe({
        next: (models) => {
          this.list.set(models);
          this.failed.set(false);
        },
        error: () => this.failed.set(true),
      });
  }
}

// Les messages, dans la page de chat comme dans la bulle de Bellarj.
@Component({
  selector: 'app-thread',
  imports: [Icon],
  host: { 'aria-live': 'polite' },
  template: `
    @for (message of conversation.messages(); track $index; let i = $index) {
      @if (message.role === 'user') {
        <p class="bubble user" dir="auto">{{ message.text }}</p>
      } @else {
        <article class="bubble">
          <p dir="auto">{{ shown(message) }}</p>
          @if (message.sources?.length) {
            <div class="sources" [class.official]="message.kind === 'sourced'">
              <strong>{{ t(message.kind === 'sourced' ? 'accordingTo' : message.kind === 'orientation' ? 'officialSite' : 'notFound') }}</strong>
              @for (source of message.sources; track source.url) {
                <a [href]="source.url" target="_blank" rel="noopener noreferrer" dir="auto">
                  <app-icon name="link" /> {{ source.title }}
                  @if (source.date) { <small>{{ t('seenOn', source.date) }}</small> }
                </a>
              }
            </div>
          }
          <div class="actions">
            @if (hasArabic(message.text)) {
              <button type="button" (click)="toggleLatin(i)">{{ t(message.latin ? 'arabicLetters' : 'latinLetters') }}</button>
            }
            <button type="button" (click)="voice.read(message.text)">
              <app-icon name="sound" /> {{ t(voice.speaking() === message.text ? 'stop' : 'listen') }}
            </button>
            @if (voice.failed() === message.text) { <span role="status">{{ t('noVoice') }}</span> }
            <small dir="ltr">{{ modelName(message.model) }}</small>
          </div>
        </article>
      }
    } @empty {
      <ng-content />
    }
    @if (conversation.loading()) {
      <p class="bubble typing" role="status">{{ t('writing') }} <i></i><i></i><i></i></p>
    }
  `,
})
export class Thread {
  private readonly models = inject(Models);
  protected readonly conversation = inject(Conversation);
  protected readonly voice = inject(VoiceService);
  protected readonly t = inject(I18n).t;
  protected readonly hasArabic = hasArabic;

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // Garde le dernier message et l'indicateur d'écriture visibles.
    effect(() => {
      this.conversation.messages();
      this.conversation.loading();
      const empty = !this.conversation.messages().length;
      setTimeout(() => (element.scrollTop = empty ? 0 : element.scrollHeight));
    });
  }

  modelName(id: string | undefined): string {
    return this.models.list().find((m) => m.id === id)?.label ?? '';
  }

  shown(message: Message): string {
    return message.latin ? toLatin(message.text) : message.text;
  }

  toggleLatin(index: number): void {
    this.conversation.messages.update((list) => list.map((m, i) => (i === index ? { ...m, latin: !m.latin } : m)));
  }
}
