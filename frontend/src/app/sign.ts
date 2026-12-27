import { Component, ElementRef, type OnInit, effect, inject, input, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Conversation } from './conversation';
import { I18n, LOCALES } from './i18n';
import { PasswordField } from './password';
import { Session } from './session';
import { Task } from './task';
import { Icon } from './ui';

export type SignMode = 'signin' | 'signup' | 'forgot';

interface GoogleId {
  initialize(options: { client_id: string; callback: (r: { credential: string }) => void }): void;
  renderButton(element: HTMLElement, options: object): void;
}

const values = (form: HTMLFormElement) => Object.fromEntries(new FormData(form)) as Record<string, string>;

// Connexion, inscription et mot de passe oublié. Le code par email sert une seule fois,
// pour vérifier l'adresse ou remplacer un mot de passe oublié.
@Component({
  selector: 'app-sign',
  imports: [Icon, PasswordField, RouterLink],
  template: `
    <div class="sign-art" aria-hidden="true"><div class="door"><div class="door-inside"></div></div><div class="sign-perch" data-perch="page"></div></div>
    <section class="card sign-card">
      @if (sentTo()) {
        <h1>{{ t(mode() === 'signup' ? 'checkMailbox' : 'newPassword') }}</h1>
        <form #codeForm (submit)="$event.preventDefault(); confirm(codeForm)">
          <label>
            <span>{{ t(mode() === 'signup' ? 'code6' : 'codeIfAccount', sentTo()) }}</span>
            <input name="code" class="code" dir="ltr" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code" />
          </label>
          @if (mode() === 'forgot') { <app-password [label]="t('newPassword')" [fresh]="true" /> }
          <button type="submit" class="btn" [disabled]="task.busy()">{{ t(mode() === 'signup' ? 'activate' : 'savePassword') }}</button>
        </form>
        <p class="tip"><app-icon name="mail" /> <span><strong>{{ t('spamTitle') }}</strong> {{ t('checkSpam') }}</span></p>
        <div class="links small">
          <button type="button" class="link" [disabled]="task.busy()" (click)="resend()">{{ t('resend') }}</button>
          <button type="button" class="link" (click)="sentTo.set('')">{{ t('otherEmail') }}</button>
        </div>
      } @else {
        @if (mode() === 'forgot') {
          <h1>{{ t('forgot') }}</h1>
          <p>{{ t('forgotText') }}</p>
        } @else {
          <div class="switch" role="group" [attr.aria-label]="t('myAccount')">
            <button type="button" [attr.aria-pressed]="mode() === 'signin'" (click)="go('signin')">{{ t('signIn') }}</button>
            <button type="button" [attr.aria-pressed]="mode() === 'signup'" (click)="go('signup')">{{ t('signUp') }}</button>
          </div>
          <h1>{{ t(mode() === 'signup' ? 'signUpTitle' : 'signInTitle') }}</h1>
          @if (mode() === 'signup') {
            <p>{{ t('signUpText') }}</p>
            <fieldset class="choice">
              <legend>{{ t('chooseLang') }}</legend>
              @for (l of locales; track l.id) {
                <label><input type="radio" name="lang" [value]="l.id" [checked]="l.id === i18n.locale()" (change)="i18n.use(l.id)" /> <span>{{ l.label }}</span></label>
              }
            </fieldset>
          }
          @if (session.googleClientId()) {
            <div #google class="google"></div>
            <p class="or"><span>{{ t('orEmail') }}</span></p>
          }
        }
        <form #form (submit)="$event.preventDefault(); submit(form)">
          @if (mode() === 'signup') {
            <label>{{ t('nameOptional') }} <input name="name" maxlength="80" autocomplete="name" dir="auto" /></label>
          }
          <label>{{ t('emailAddress') }} <input name="email" type="email" required maxlength="254" autocomplete="username" dir="ltr" /></label>
          @if (mode() !== 'forgot') { <app-password [label]="t('password')" [fresh]="mode() === 'signup'" /> }
          @if (mode() === 'signup') {
            <label class="check"><input name="newsletter" type="checkbox" /> <span>{{ t('alsoNews') }}</span></label>
          }
          <button type="submit" class="btn" [disabled]="task.busy()">{{ t(mode() === 'signin' ? 'signIn' : mode() === 'signup' ? 'signUp' : 'getCode') }}</button>
        </form>
        @if (mode() === 'signin') {
          <button type="button" class="link" (click)="go('forgot')">{{ t('forgotLink') }}</button>
          <p class="hint">{{ t('noPasswordYet') }}</p>
        }
        @if (mode() === 'forgot') {
          <button type="button" class="link" (click)="go('signin')">{{ t('backToSignIn') }}</button>
        }
      }
      @if (task.message()) {
        <p class="alert" [class.ok]="task.done()" role="alert">{{ task.message() }}</p>
      }
      <p class="hint"><app-icon name="lock" /> <a routerLink="/confidentialite">{{ t('whatWeKeep') }}</a></p>
    </section>
  `,
})
export class Sign implements OnInit {
  private readonly router = inject(Router);
  private readonly conversation = inject(Conversation);
  private readonly google = viewChild<ElementRef<HTMLElement>>('google');
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly session = inject(Session);
  protected readonly locales = LOCALES;
  protected readonly task = new Task(this.i18n);
  readonly start = input<SignMode>('signin');
  protected readonly mode = signal<SignMode>('signin');
  protected readonly sentTo = signal('');
  // Gardé en mémoire le temps de recevoir le code, jamais dans le navigateur.
  private pending: Record<string, string> = {};

  constructor() {
    effect(() => {
      const element = this.google()?.nativeElement;
      const clientId = this.session.googleClientId();
      if (element && clientId) void this.showGoogle(element, clientId, this.i18n.locale());
    });
  }

  ngOnInit(): void {
    this.mode.set(this.start());
  }

  protected go(mode: SignMode): void {
    this.mode.set(mode);
    this.task.message.set('');
  }

  submit = (form: HTMLFormElement) =>
    this.task.run(async () => {
      const fields = values(form);
      fields['email'] = fields['email'].trim();
      if (this.mode() === 'signin') return this.enter(await this.session.login(fields['email'], fields['password']));
      this.pending = fields;
      await this.ask();
      this.sentTo.set(fields['email']);
    });

  protected resend = () =>
    this.task.run(async () => {
      await this.ask();
      this.task.say(this.t('resent'));
    });

  private ask() {
    const signup = this.mode() === 'signup';
    return this.session.requestCode(this.pending['email'], signup ? 'signup' : 'reset', this.i18n.locale(), signup ? this.pending['password'] : undefined);
  }

  confirm = (form: HTMLFormElement) =>
    this.task.run(async () => {
      const { email, name, newsletter, password } = { ...this.pending, ...values(form) } as Record<string, string>;
      const result = await this.session.setPassword({
        email,
        password,
        code: values(form)['code'].trim(),
        lang: this.i18n.locale(),
        ...(name?.trim() && { name: name.trim() }),
        ...(newsletter && { newsletter: true }),
      });
      this.pending = {};
      return this.enter(result);
    });

  private async enter({ created }: { created: boolean }): Promise<void> {
    await this.router.navigateByUrl('/chat');
    if (created) this.conversation.notice.set(this.t('welcomeNotice'));
  }

  // Le script de Google n'est chargé que sur cette page, et seulement si la connexion Google est configurée.
  private async showGoogle(element: HTMLElement, clientId: string, locale: string): Promise<void> {
    try {
      await loadGoogle();
    } catch {
      this.task.message.set(this.t('googleFailed'));
      return;
    }
    if (!element.isConnected) return;
    const id = (window as unknown as { google: { accounts: { id: GoogleId } } }).google.accounts.id;
    id.initialize({
      client_id: clientId,
      callback: ({ credential }) => void this.task.run(async () => this.enter(await this.session.google(credential, this.i18n.locale()))),
    });
    element.replaceChildren();
    id.renderButton(element, { theme: 'outline', size: 'large', text: 'continue_with', locale, width: Math.min(360, element.clientWidth || 300) });
  }
}

let googleScript: Promise<void> | undefined;
function loadGoogle(): Promise<void> {
  return (googleScript ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      googleScript = undefined;
      reject(new Error('Google'));
    };
    document.head.append(script);
  }));
}
