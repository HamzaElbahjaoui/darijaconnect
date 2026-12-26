import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { I18n, LOCALES } from './i18n';
import { PEOPLE } from './people';
import { Session } from './session';
import { Theme } from './theme';

// Tracés 24 × 24, en contour.
const ICONS = {
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3',
  stop: 'M7 7h10v10H7z',
  send: 'M5 12h13M12 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  sound: 'M4 10v4h4l5 4V6L8 10H4ZM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  mute: 'M4 10v4h4l5 4V6L8 10H4ZM16 9.500l5 5M21 9.500l-5 5',
  sun: 'M12 16.500a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.600L19 19M19 5l-1.4 1.400M6.4 17.600L5 19',
  moon: 'M20 14.500A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.500Z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  link: 'M14 5h5v5M19 5l-8 8M17 14v5H5V7h5',
  close: 'M6 6l12 12M18 6 6 18',
  talk: 'M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4',
  menu: 'M4 7h16M4 12h16M4 17h16',
  pause: 'M9 6v12M15 6v12',
  play: 'M8 5l11 7-11 7z',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  pin: 'M12 21c-5-6-7-8.5-7-11.500a7 7 0 0 1 14 0C19 12.5 17 15 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16',
  linkedin: 'M5.5 10v9M5.5 5.500v.01M10.5 19v-9M10.5 14a4 4 0 0 1 8 0v5',
  github: 'M9 19c-4 1.2-4-2-6-2.500M15 21v-3.500c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.200s-1.1-.3-3.5 1.300a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.100a4.2 4.2 0 0 0-.1 3.200A4.6 4.6 0 0 0 4 9.500c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21',
  // Un dessin par service (identifiants du catalogue).
  cin: 'M3 5h18v14H3zM8.5 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM5.5 16c.5-2 5.5-2 6 0M14.5 9h4M14.5 12.500h4M14.5 16h2.5',
  cnss: 'M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9ZM12 12v6a2.2 2.2 0 0 0 4.4 0M12 3v-1',
  transport: 'M6 4h12a1 1 0 0 1 1 1v11H5V5a1 1 0 0 1 1-1ZM5 11h14M12 4v7M8.5 13.700v.01M15.5 13.700v.01M8 16l-2.5 4M16 16l2.5 4',
  passeport: 'M6 3h12v18H6zM12 13.500a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM8.5 10h7M12 6.500c-2 2-2 5 0 7M12 6.500c2 2 2 5 0 7M9.5 17.500h5',
  etat_civil: 'M6 3h8l4 4v14H6zM14 3v4h4M9 11h6M9 14h6M9 17h3',
  impots: 'M6 3h12v18l-2.4-1.600L13.2 21 12 19.5 10.8 21l-2.4-1.600L6 21zM9.5 14.500l5-6M9.7 9.200v.01M14.3 13.800v.01',
  permis_vehicule: 'M4 16v-4l2-5.500h12L20 12v4zM4 12h16M6 16v2.500M18 16v2.500M7.5 14v.01M16.5 14v.01',
  justice: 'M12 4v16M8 20h8M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5z',
  consulat: 'M6 21V3M6 4h12l-3 4 3 4H6M3.5 21h5',
  emploi: 'M3 8h18v11H3zM9 8V5h6v3M3 13h18M12 12v2',
  education: 'M12 5 2 9.5 12 14l10-4.500zM6 11.500V16c3 2.5 9 2.5 12 0v-4.500M22 9.500V15',
  aide_sociale: 'M12 11C9 8.5 7.5 7 7.5 5.400A2.3 2.3 0 0 1 12 4.500a2.3 2.3 0 0 1 4.5.9C16.5 7 15 8.5 12 11ZM3 14h4l4 2h3M7 14v6M7 19.500l6 1.5 8-4.500c-.5-1.5-2-1.5-3-1l-4 1.5',
  retraite: 'M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9',
  foncier: 'M3 11l9-7 9 7M5 9.500V20h14V9.500M10 20v-5a2 2 0 0 1 4 0v5',
  entreprise: 'M4 9l1.5-5h13L20 9M4 9c0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0M5.5 11.500V20h13v-8.500M10 20v-5h4v5',
  eau_electricite: 'M9 3C6 7 4 9.5 4 12a5 5 0 0 0 8.5 3.500M15 5l-4 7h5l-3 8 7-10h-5l2-5z',
  douane: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8M8 6l8 4',
  reclamation: 'M4 10v4h3l9 4V6l-9 4zM8 14l1.5 6M19 9.500a4 4 0 0 1 0 5',
  autoroute: 'M8 3 4 21M16 3l4 18M12 4v3M12 10.500v3M12 17v3',
  sante: 'M12 20C6 15.5 3 12.5 3 9a4.5 4.5 0 0 1 9-1.500A4.5 4.5 0 0 1 21 9c0 3.5-3 6.5-9 11ZM7 12h3l1.5-3 2 5 1.2-2H17',
  key: 'M8 19a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9ZM11.300 11.300 20 3M16.500 6.200l3 3M14 8.500l2 2',
  eye: 'M2.500 12C5 7.500 8.300 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-5.800 6.500-9.500 6.500S5 16.500 2.500 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  eyeOff: 'M4 4l16 16M9.500 6A9 9 0 0 1 12 5.500c3.700 0 7 2 9.500 6.500a16 16 0 0 1-2.700 3.500M6 7.700A15 15 0 0 0 2.500 12C5 16.500 8.300 18.500 12 18.500a9 9 0 0 0 4-.900M10 10a3 3 0 0 0 4 4',
  doors: 'M4 20V11a8 8 0 0 1 16 0v9zM12 3v17M9.500 13v2M14.500 13v2',
  chat: 'M4 5h16v11h-8l-5 4v-4H4zM8.500 10.500v.010M12 10.500v.010M15.500 10.500v.010',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c1-4 4-6 8-6s7 2 8 6',
};

export type IconName = keyof typeof ICONS;
export const iconPath = (name: IconName): string => ICONS[name];
export const isIcon = (name: string): name is IconName => name in ICONS;

@Component({
  selector: 'app-icon',
  template: `<svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="path()" /></svg>`,
})
export class Icon {
  readonly name = input.required<IconName>();
  protected readonly path = computed(() => ICONS[this.name()]);
}

@Component({
  selector: 'app-brand',
  imports: [RouterLink],
  template: `<a routerLink="/" class="brand"><img src="logo.svg" alt="" width="40" height="40" /><span>DarijaConnect</span></a>`,
})
export class Brand {}

// Langue et thème, dans l'en-tête comme dans le chat.
@Component({
  selector: 'app-prefs',
  imports: [Icon],
  template: `
    <label class="lang">
      <app-icon name="globe" />
      <select [attr.aria-label]="i18n.t('language')" (change)="i18n.use($any($event.target).value)">
        @for (l of locales; track l.id) {
          <option [value]="l.id" [selected]="l.id === i18n.locale()">{{ l.label }}</option>
        }
      </select>
    </label>
    <button type="button" class="icon" [attr.aria-label]="i18n.t(theme.dark() ? 'toLight' : 'toDark')" [title]="i18n.t(theme.dark() ? 'toLight' : 'toDark')" (click)="theme.toggle()">
      <app-icon [name]="theme.dark() ? 'sun' : 'moon'" />
    </button>
  `,
})
export class Prefs {
  protected readonly locales = LOCALES;
  protected readonly i18n = inject(I18n);
  protected readonly theme = inject(Theme);
}

// Un seul menu : une ligne sur grand écran, un volet qui s'ouvre sur téléphone.
@Component({
  selector: 'app-topbar',
  imports: [Brand, Icon, Prefs, RouterLink, RouterLinkActive],
  host: { '(keydown.escape)': 'menu.set(false)' },
  template: `
    <header class="topbar">
      <app-brand />
      <a routerLink="/chat" class="btn quick"><app-icon name="chat" /> {{ t('chat') }}</a>
      <button type="button" class="icon burger" aria-controls="nav" [attr.aria-expanded]="menu()" [attr.aria-label]="t(menu() ? 'closeMenu' : 'openMenu')" (click)="menu.set(!menu())">
        <app-icon [name]="menu() ? 'close' : 'menu'" />
      </button>
      <nav id="nav" [class.open]="menu()" [attr.aria-label]="t('mainNav')">
        <div class="tabs-nav" (click)="menu.set(false)">
          <a routerLink="/" fragment="services"><app-icon name="doors" /> {{ t('services') }}</a>
          <a routerLink="/chat" routerLinkActive="here"><app-icon name="chat" /> {{ t('chat') }}</a>
          <a routerLink="/" fragment="contact"><app-icon name="mail" /> {{ t('contact') }}</a>
          @if (session.user()?.admin) {
            <a routerLink="/admin" routerLinkActive="here"><app-icon name="settings" /> {{ t('admin') }}</a>
          }
        </div>
        <app-prefs />
        <div class="enter" (click)="menu.set(false)">
          @if (session.user(); as user) {
            <a routerLink="/connexion" class="btn ghost account"><span class="medal" aria-hidden="true">{{ user.email.charAt(0).toUpperCase() }}</span> {{ t('myAccount') }}</a>
          } @else {
            <a routerLink="/connexion" class="btn ghost">{{ t('signIn') }}</a>
            <a routerLink="/inscription" class="btn">{{ t('signUp') }}</a>
          }
        </div>
      </nav>
    </header>
  `,
})
export class Topbar {
  protected readonly t = inject(I18n).t;
  protected readonly session = inject(Session);
  protected readonly menu = signal(false);
}

export const CONTACT_EMAIL = 'darija.connect.chat@gmail.com';

@Component({
  selector: 'app-footer',
  imports: [Brand, Icon, RouterLink],
  template: `
    <footer class="footer">
      <div class="footer-inside">
        <div>
          <app-brand />
          <p lang="ar" dir="rtl" class="motto">سوّل بالدارجة، وخد الجواب من المصدر.</p>
        </div>
        <address>
          <h2>{{ t('findUs') }}</h2>
          <p><app-icon name="pin" /> {{ t('place') }}</p>
          <p><app-icon name="mail" /> <a [href]="'mailto:' + email">{{ email }}</a></p>
        </address>
        <nav [attr.aria-label]="t('footerNav')">
          <h2>DarijaConnect</h2>
          <a routerLink="/chat">{{ t('openChat') }}</a>
          <a routerLink="/" fragment="contact">{{ t('contactUs') }}</a>
          <a routerLink="/developpeurs">{{ t('contactDevs') }}</a>
          <a routerLink="/connexion">{{ t('getNews') }}</a>
          <a routerLink="/confidentialite">{{ t('privacy') }}</a>
        </nav>
        <section class="devs">
          <h2>{{ t('devTitle') }}</h2>
          @for (person of people; track person.name) {
            <div>
              <strong>{{ person.name }}</strong>
              <a [href]="person.linkedin" target="_blank" rel="noopener noreferrer" [attr.aria-label]="'LinkedIn, ' + person.name"><app-icon name="linkedin" /> LinkedIn</a>
              <a [href]="person.github" target="_blank" rel="noopener noreferrer" [attr.aria-label]="'GitHub, ' + person.name"><app-icon name="github" /> GitHub</a>
            </div>
          }
        </section>
      </div>
      <p class="legal">{{ t('legal') }}</p>
    </footer>
  `,
})
export class Footer {
  protected readonly t = inject(I18n).t;
  protected readonly email = CONTACT_EMAIL;
  protected readonly people = PEOPLE;
}
