import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Session } from './session';

// Tracés 24 × 24, en contour.
const ICONS = {
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3',
  stop: 'M7 7h10v10H7z',
  send: 'M5 12h13M12 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  sound: 'M4 10v4h4l5 4V6L8 10H4ZM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  link: 'M14 5h5v5M19 5l-8 8M17 14v5H5V7h5',
  close: 'M6 6l12 12M18 6 6 18',
  talk: 'M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4',
  menu: 'M4 7h16M4 12h16M4 17h16',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c1-4 4-6 8-6s7 2 8 6',
};

@Component({
  selector: 'app-icon',
  template: `<svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="path()" /></svg>`,
})
export class Icon {
  readonly name = input.required<keyof typeof ICONS>();
  protected readonly path = computed(() => ICONS[this.name()]);
}

@Component({
  selector: 'app-brand',
  imports: [RouterLink],
  template: `<a routerLink="/" class="brand"><img src="logo.svg" alt="" width="40" height="40" /><span>DarijaConnect</span></a>`,
})
export class Brand {}

@Component({
  selector: 'app-topbar',
  imports: [Brand, RouterLink],
  template: `
    <header class="topbar">
      <app-brand />
      <nav aria-label="Navigation principale">
        <a routerLink="/chat">Chat</a>
        @if (session.user()?.admin) {
          <a routerLink="/admin">Admin</a>
        }
        <a routerLink="/connexion" class="btn ghost">{{ session.user() ? 'Mon compte' : 'Se connecter' }}</a>
      </nav>
    </header>
  `,
})
export class Topbar {
  protected readonly session = inject(Session);
}
