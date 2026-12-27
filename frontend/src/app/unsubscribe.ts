import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { I18n } from './i18n';
import { Footer, Topbar } from './ui';

// Le désabonnement demande un clic : certaines messageries ouvrent seules les liens reçus.
@Component({
  selector: 'app-unsubscribe',
  imports: [Footer, RouterLink, Topbar],
  template: `
    <app-topbar />
    <main class="page narrow">
      <h1>{{ t('unsubTitle') }}</h1>
      @switch (state()) {
        @case ('done') {
          <p role="status">{{ t('unsubDone') }}</p>
          <a routerLink="/" class="btn ghost">{{ t('backHome') }}</a>
        }
        @default {
          <p>{{ t('unsubText') }}</p>
          <button type="button" class="btn" (click)="confirm()">{{ t('unsubDo') }}</button>
          @if (state() === 'failed') {
            <p class="alert" role="alert">{{ t('unsubFailed') }}</p>
          }
        }
      }
    </main>
    <app-footer />
  `,
})
export class Unsubscribe {
  protected readonly t = inject(I18n).t;
  private readonly http = inject(HttpClient);
  private readonly query = inject(ActivatedRoute).snapshot.queryParamMap;
  protected readonly state = signal<'' | 'done' | 'failed'>('');

  confirm(): void {
    const params = { u: this.query.get('u') ?? '', t: this.query.get('t') ?? '' };
    this.http.post('/api/newsletter/unsubscribe', null, { params }).subscribe({
      next: () => this.state.set('done'),
      error: () => this.state.set('failed'),
    });
  }
}
