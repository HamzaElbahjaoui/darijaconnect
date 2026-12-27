import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from './i18n';
import { CONTACT_EMAIL, Icon } from './ui';

@Component({
  selector: 'app-contact',
  imports: [Icon, RouterLink],
  template: `
    <section id="contact" class="block contact">
      <div class="contact-text">
        <h2>{{ t('contactUs') }}</h2>
        <p>{{ t('contactText') }}</p>
        <p><app-icon name="pin" /> {{ t('place') }}</p>
        <p><app-icon name="mail" /> <a [href]="'mailto:' + email">{{ email }}</a></p>
        <p><app-icon name="code" /> <a routerLink="/developpeurs">{{ t('contactDevs') }}</a></p>
        <p class="hint">{{ t('contactHint') }}</p>
        <div class="perch" data-perch="page" data-tip="sayContact"></div>
      </div>
      <form #form (submit)="$event.preventDefault(); send(form)">
        <label>{{ t('yourName') }} <input name="name" required minlength="2" maxlength="80" autocomplete="name" /></label>
        <label>{{ t('yourEmail') }} <input name="email" type="email" required maxlength="254" autocomplete="email" /></label>
        <label>{{ t('yourMessage') }} <textarea name="message" rows="5" dir="auto" required minlength="10" maxlength="3000"></textarea></label>
        <input name="website" class="trap" tabindex="-1" autocomplete="off" aria-hidden="true" />
        <button type="submit" class="btn" [disabled]="busy()"><app-icon name="send" /> {{ t(busy() ? 'sending' : 'sendMessage') }}</button>
        @if (message()) {
          <p class="alert" [class.ok]="sent()" role="status">{{ message() }}</p>
        }
      </form>
    </section>
  `,
})
export class Contact {
  private readonly http = inject(HttpClient);
  protected readonly t = inject(I18n).t;
  protected readonly email = CONTACT_EMAIL;
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);
  protected readonly message = signal('');

  send(form: HTMLFormElement): void {
    this.busy.set(true);
    this.message.set('');
    this.http.post('/api/contact', Object.fromEntries(new FormData(form))).subscribe({
      next: () => {
        this.busy.set(false);
        this.sent.set(true);
        this.message.set(this.t('sent'));
        form.reset();
      },
      error: (error: HttpErrorResponse) => {
        this.busy.set(false);
        this.sent.set(false);
        this.message.set(
          error.status === 429
            ? this.t('tooManyMessages')
            : error.status === 400
              ? this.t('checkMessage')
              : this.t('notSent', CONTACT_EMAIL),
        );
      },
    });
  }
}
