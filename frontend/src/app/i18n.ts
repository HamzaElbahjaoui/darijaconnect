import { Injectable, effect, signal } from '@angular/core';
import { FROM_SERVER, TEXTS, type Key } from './texts';

export type Locale = 'fr' | 'ar' | 'en';
export const LOCALES: { id: Locale; label: string }[] = [
  { id: 'fr', label: 'Français' },
  { id: 'ar', label: 'الدارجة' },
  { id: 'en', label: 'English' },
];

// Choix gardés dans ce navigateur seulement. Le stockage peut être refusé : on fait alors sans.
export function recall(key: string): string | null {
  try {
    return localStorage.getItem(`dc_${key}`);
  } catch {
    return null;
  }
}
export function remember(key: string, value: string): void {
  try {
    localStorage.setItem(`dc_${key}`, value);
  } catch {
    // Navigation privée stricte : le choix ne dure que le temps de la page.
  }
}

function first(): Locale {
  const wanted = recall('langue') ?? globalThis.navigator?.language?.slice(0, 2);
  return wanted === 'ar' || wanted === 'en' ? wanted : 'fr';
}

@Injectable({ providedIn: 'root' })
export class I18n {
  readonly locale = signal<Locale>(first());

  constructor() {
    effect(() => {
      const locale = this.locale();
      document.documentElement.lang = locale === 'ar' ? 'ar-MA' : locale;
      document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    });
  }

  use(locale: Locale): void {
    this.locale.set(locale);
    remember('langue', locale);
  }

  readonly pick = <T>(fr: T, ar: T, en: T): T => ({ fr, ar, en })[this.locale()];

  readonly t = (key: Key, value?: string): string => {
    const [fr, ar, en] = TEXTS[key];
    const text = this.pick<string>(fr, ar, en);
    return value === undefined ? text : text.replace('{}', () => value);
  };

  // Message d'erreur du serveur dans la langue choisie, ou `fallback` si on ne le connaît pas.
  fromServer(detail: unknown, fallback: Key): string {
    if (typeof detail !== 'string') return this.t(fallback);
    const key = FROM_SERVER[detail];
    return key ? this.t(key) : this.locale() === 'fr' ? detail : this.t(fallback);
  }
}
