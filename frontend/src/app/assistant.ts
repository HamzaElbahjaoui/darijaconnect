import { Component, ElementRef, type OnDestroy, type OnInit, inject, input, output, signal, viewChild } from '@angular/core';
import { Icon } from './ui';
import { VoiceService } from './voice.service';

export interface Answer {
  text: string;
  spoken: string;
}

type State = 'listening' | 'thinking' | 'speaking' | 'paused';

const LABELS: Record<State, { ar: string; fr: string }> = {
  listening: { ar: 'كنسمعك…', fr: 'Parlez, je vous écoute' },
  thinking: { ar: 'كنقلب ليك…', fr: 'Je cherche la réponse' },
  speaking: { ar: 'كنجاوبك', fr: 'Touchez l’étoile pour m’interrompre' },
  paused: { ar: 'ورك باش تهضر', fr: 'Touchez l’étoile pour parler' },
};

// Conversation à voix haute : écouter, chercher, répondre, puis écouter de nouveau.
@Component({
  selector: 'app-assistant',
  imports: [Icon],
  template: `
    <dialog #dialog class="assistant" aria-label="Assistant vocal" (cancel)="closed.emit()">
      <header>
        <label>Voix
          <select (change)="voice.gender.set($any($event.target).value)">
            <option value="f" [selected]="voice.gender() === 'f'">امرأة (femme)</option>
            <option value="m" [selected]="voice.gender() === 'm'">راجل (homme)</option>
          </select>
        </label>
        <button type="button" class="icon" aria-label="Fermer l’assistant vocal" (click)="closed.emit()"><app-icon name="close" /></button>
      </header>
      <button type="button" [class]="'star ' + state()" [attr.aria-label]="labels[state()].fr" (click)="tap()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12.00,1.00 15.22,4.22 19.78,4.22 19.78,8.78 23.00,12.00 19.78,15.22 19.78,19.78 15.22,19.78 12.00,23.00 8.78,19.78 4.22,19.78 4.22,15.22 1.00,12.00 4.22,8.78 4.22,4.22 8.78,4.22" /></svg>
        <app-icon [name]="state() === 'speaking' ? 'sound' : 'mic'" />
      </button>
      <p class="state" role="status"><strong lang="ar" dir="rtl">{{ labels[state()].ar }}</strong><span>{{ labels[state()].fr }}</span></p>
      <div class="words" aria-live="polite">
        @if (question()) { <p class="asked" dir="auto">{{ question() }}</p> }
        @if (answer()) { <p dir="auto">{{ answer() }}</p> }
        @if (problem()) { <p class="alert" role="alert">{{ problem() }}</p> }
      </div>
      @if (voice.backup()) {
        <p class="fine">Voix de secours : le quota gratuit de la voix principale est épuisé pour le moment.</p>
      }
      <p class="fine">La réponse et ses sources restent dans la discussion. Ne dites aucune donnée personnelle.</p>
    </dialog>
  `,
})
export class Assistant implements OnInit, OnDestroy {
  // Envoie la question dans la discussion et rend la réponse, ou undefined en cas d'échec.
  readonly ask = input.required<(question: string) => Promise<Answer | undefined>>();
  readonly closed = output<void>();

  protected readonly voice = inject(VoiceService);
  protected readonly labels = LABELS;
  protected readonly state = signal<State>('paused');
  protected readonly question = signal('');
  protected readonly answer = signal('');
  protected readonly problem = signal('');
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  // Change à chaque interruption : les étapes d'un ancien tour s'arrêtent d'elles-mêmes.
  private turn = 0;

  ngOnInit(): void {
    this.dialog().nativeElement.showModal?.();
    this.voice.unlock();
    void this.listen();
  }

  ngOnDestroy(): void {
    this.turn++;
    this.voice.stop();
    this.voice.silence();
  }

  tap(): void {
    this.voice.unlock();
    if (this.state() === 'thinking') return;
    if (this.state() === 'listening') return this.voice.stop();
    this.voice.silence();
    void this.listen();
  }

  private async listen(): Promise<void> {
    const turn = ++this.turn;
    this.problem.set('');
    this.state.set('listening');
    let heard = '';
    try {
      heard = await this.voice.hear((text) => {
        if (turn !== this.turn) return;
        this.answer.set('');
        this.question.set(text);
      });
    } catch (error) {
      if (turn === this.turn) this.problem.set((error as Error).message);
    }
    if (turn !== this.turn) return;
    if (!heard) return this.state.set('paused');

    this.state.set('thinking');
    const answer = await this.ask()(heard);
    if (turn !== this.turn) return;
    if (!answer) {
      this.problem.set('La réponse n’est pas arrivée. Reposez votre question.');
      return this.state.set('paused');
    }
    this.answer.set(answer.text);
    this.state.set('speaking');
    const spoken = await this.voice.say(answer.spoken);
    if (turn !== this.turn) return;
    if (!spoken) {
      this.problem.set('Aucune voix disponible pour le moment. Réessayez dans une minute.');
      return this.state.set('paused');
    }
    void this.listen();
  }
}
