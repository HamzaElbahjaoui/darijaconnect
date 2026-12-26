import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Topbar } from './ui';

// Le désabonnement demande un clic : certaines messageries ouvrent seules les liens reçus.
@Component({
  selector: 'app-unsubscribe',
  imports: [RouterLink, Topbar],
  template: `
    <app-topbar />
    <main class="page narrow">
      <h1>Se désabonner</h1>
      @switch (state()) {
        @case ('done') {
          <p role="status">C’est fait : vous ne recevrez plus les nouvelles de DarijaConnect.</p>
          <a routerLink="/" class="btn ghost">Retour à l’accueil</a>
        }
        @default {
          <p>Vous ne recevrez plus nos nouvelles. Votre compte et vos discussions restent en place.</p>
          <button type="button" class="btn" (click)="confirm()">Me désabonner</button>
          @if (state() === 'failed') {
            <p class="alert" role="alert">Ce lien ne marche pas. Vous pouvez aussi changer ce choix dans votre compte.</p>
          }
        }
      }
    </main>
  `,
})
export class Unsubscribe {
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
