import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface User {
  email: string;
  admin: boolean;
  newsletter?: boolean;
}

// Le jeton de session est dans un cookie que JavaScript ne peut pas lire.
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly http = inject(HttpClient);

  readonly user = signal<User | null>(null);
  readonly googleClientId = signal<string | null>(null);
  ready = this.refresh();

  async refresh(): Promise<User | null> {
    try {
      const res = await firstValueFrom(
        this.http.get<{ user: User | null; googleClientId: string | null }>('/api/auth/me'),
      );
      this.user.set(res.user);
      this.googleClientId.set(res.googleClientId);
    } catch {
      this.user.set(null);
    }
    return this.user();
  }

  requestCode(email: string) {
    return firstValueFrom(this.http.post('/api/auth/code', { email }));
  }

  async verify(email: string, code: string) {
    await firstValueFrom(this.http.post('/api/auth/verify', { email, code }));
    return (this.ready = this.refresh());
  }

  async google(credential: string) {
    await firstValueFrom(this.http.post('/api/auth/google', { credential }));
    return (this.ready = this.refresh());
  }

  async logout() {
    await firstValueFrom(this.http.post('/api/auth/logout', {}));
    return (this.ready = this.refresh());
  }

  async logoutEverywhere() {
    await firstValueFrom(this.http.post('/api/auth/logout-all', {}));
    return (this.ready = this.refresh());
  }

  async subscribe(subscribed: boolean) {
    await firstValueFrom(this.http.put('/api/newsletter', { subscribed }));
    return (this.ready = this.refresh());
  }

  async deleteAccount() {
    await firstValueFrom(this.http.delete('/api/auth/account'));
    return (this.ready = this.refresh());
  }
}
