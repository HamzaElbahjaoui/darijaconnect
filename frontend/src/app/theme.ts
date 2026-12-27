import { Injectable, effect, signal } from '@angular/core';
import { recall, remember } from './i18n';

// Clair ou sombre. Sans choix de la personne, on suit son système. index.html applique déjà
// le thème avant l'affichage pour éviter un éclair blanc.
@Injectable({ providedIn: 'root' })
export class Theme {
  readonly dark = signal((recall('theme') ?? (globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark');

  constructor() {
    effect(() => {
      document.documentElement.dataset['theme'] = this.dark() ? 'dark' : 'light';
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', this.dark() ? '#0b1f1a' : '#0d5c46');
    });
  }

  toggle(): void {
    this.dark.update((d) => !d);
    remember('theme', this.dark() ? 'dark' : 'light');
  }
}
