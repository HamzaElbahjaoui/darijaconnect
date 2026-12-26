import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, Injectable, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { provideRouter, type RouterStateSnapshot, TitleStrategy, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';
import { I18n } from './i18n';
import type { Key } from './texts';

// Le titre d'une route est une clé de texte : il suit la langue choisie.
@Injectable()
class Titles extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly i18n = inject(I18n);

  updateTitle(state: RouterStateSnapshot): void {
    const key = this.buildTitle(state) as Key | undefined;
    this.title.setTitle(`${this.i18n.t(key ?? 'heroTitle')} · DarijaConnect`);
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' })),
    provideHttpClient(),
    { provide: TitleStrategy, useClass: Titles },
  ],
};
