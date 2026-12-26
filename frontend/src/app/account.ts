import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Session } from './session';
import { Topbar } from './ui';

interface GoogleId {
  initialize(options: { client_id: string; callback: (r: { credential: string }) => void }): void;
  renderButton(element: HTMLElement, options: object): void;
}

@Component({
  selector: 'app-account',
  imports: [RouterLink, Topbar],
  template: `
    <app-topbar />
    <main class="page narrow">
      <img src="logo.svg" alt="" width="72" height="72" />
      @if (session.user(); as user) {
        <h1>Mon compte</h1>
        <p>Connecté avec <strong>{{ user.email }}</strong></p>
        <a routerLink="/chat" class="btn">Ouvrir le chat</a>
        @if (user.admin) {
          <a routerLink="/admin" class="btn ghost">Administration</a>
        }
        <button type="button" class="btn ghost" (click)="run(logout)">Se déconnecter</button>
        <button type="button" class="btn ghost" (click)="run(logoutEverywhere)">Déconnecter tous les appareils</button>
        <hr />
        <label class="check">
          <input #news type="checkbox" [checked]="user.newsletter" [disabled]="busy()" (change)="subscribe(news)" />
          Recevoir par email les nouveautés de DarijaConnect
        </label>
        <hr />
        <button type="button" class="btn danger" (click)="run(clearHistory)">Effacer mon historique</button>
        <button type="button" class="btn danger" (click)="run(deleteAccount)">Supprimer mon compte</button>
      } @else {
        <h1>Se connecter ou créer un compte</h1>
        <p>Le compte sert à retrouver vos discussions. Il se crée à la première connexion, sans mot de passe.</p>
        @if (session.googleClientId()) {
          <div #google class="google"></div>
          <p class="or">ou par email</p>
        }
        @if (!sentTo()) {
          <form (submit)="$event.preventDefault(); send(email.value)">
            <label>Adresse email <input #email type="email" required maxlength="254" autocomplete="email" /></label>
            <button type="submit" class="btn" [disabled]="busy()">Recevoir un code</button>
          </form>
        } @else {
          <form (submit)="$event.preventDefault(); verify(code.value)">
            <label>
              Code à 6 chiffres envoyé à {{ sentTo() }}
              <input #code class="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code" />
            </label>
            <button type="submit" class="btn" [disabled]="busy()">Se connecter</button>
            <button type="button" class="btn ghost" (click)="sentTo.set('')">Changer d’adresse</button>
          </form>
        }
        <p class="hint"><a routerLink="/confidentialite">Ce que nous gardons</a></p>
      }
      @if (message()) {
        <p class="alert" role="alert">{{ message() }}</p>
      }
    </main>
  `,
})
export class Account {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly google = viewChild<ElementRef<HTMLElement>>('google');
  protected readonly session = inject(Session);
  protected readonly sentTo = signal('');
  protected readonly busy = signal(false);
  protected readonly message = signal('');

  constructor() {
    effect(() => {
      const element = this.google()?.nativeElement;
      const clientId = this.session.googleClientId();
      if (element && clientId) this.showGoogle(element, clientId);
    });
  }

  send = (email: string) =>
    this.run(async () => {
      await this.session.requestCode(email.trim());
      this.sentTo.set(email.trim());
    });

  verify = (code: string) =>
    this.run(async () => {
      await this.session.verify(this.sentTo(), code.trim());
      await this.router.navigateByUrl('/chat');
    });

  logout = async () => void (await this.session.logout());

  logoutEverywhere = async () => {
    await this.session.logoutEverywhere();
    this.message.set('Tous les appareils sont déconnectés.');
  };

  async subscribe(box: HTMLInputElement): Promise<void> {
    await this.run(async () => void (await this.session.subscribe(box.checked)));
    box.checked = !!this.session.user()?.newsletter;
  }

  clearHistory = async () => {
    if (!confirm('Effacer toutes vos discussions ?')) return;
    await firstValueFrom(this.http.delete('/api/conversations'));
    this.message.set('Historique effacé.');
  };

  deleteAccount = async () => {
    if (confirm('Supprimer votre compte et toutes vos discussions ?')) await this.session.deleteAccount();
  };

  async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.message.set('');
    try {
      await action();
    } catch (error) {
      const e = error as HttpErrorResponse;
      const detail = e.error?.message;
      this.message.set(
        e.status === 429 && !/minute/.test(detail)
          ? 'Trop d’essais. Attendez une minute.'
          : e.status === 400
            ? 'Vérifiez l’adresse ou le code saisi.'
            : (detail ?? 'Le serveur ne répond pas.'),
      );
    } finally {
      this.busy.set(false);
    }
  }

  // Le script de Google n'est chargé que sur cette page, et seulement si la connexion Google est configurée.
  private showGoogle(element: HTMLElement, clientId: string): void {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      const id = (window as unknown as { google: { accounts: { id: GoogleId } } }).google.accounts.id;
      id.initialize({
        client_id: clientId,
        callback: ({ credential }) =>
          this.run(async () => {
            await this.session.google(credential);
            await this.router.navigateByUrl('/chat');
          }),
      });
      id.renderButton(element, { theme: 'outline', size: 'large', text: 'continue_with', locale: 'fr' });
    };
    script.onerror = () => this.message.set('Le bouton Google ne se charge pas. Utilisez votre email.');
    document.head.append(script);
  }
}
