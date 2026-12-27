import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from './i18n';
import { PEOPLE } from './people';
import { Footer, Icon, Topbar } from './ui';

@Component({
  selector: 'app-developers',
  imports: [Footer, Icon, RouterLink, Topbar],
  template: `
    <app-topbar />
    <main class="page">
      <h1>{{ t('devTitle') }}</h1>
      <p class="lead">{{ t('devText') }}</p>
      <div class="people">
        @for (person of people; track person.name) {
          <article class="person">
            <div class="portrait" aria-hidden="true"><span>{{ person.initials }}</span></div>
            <h2>{{ person.name }}</h2>
            <p>{{ t('devRole') }}</p>
            <div class="links">
              <a class="btn" [href]="person.linkedin" target="_blank" rel="noopener noreferrer"><app-icon name="linkedin" /> LinkedIn</a>
              <a class="btn ghost" [href]="person.github" target="_blank" rel="noopener noreferrer"><app-icon name="github" /> GitHub</a>
            </div>
          </article>
        }
      </div>
      <p>{{ t('devQuestion') }} <a routerLink="/" fragment="contact">{{ t('devWrite') }}</a>.</p>
    </main>
    <app-footer />
  `,
})
export class Developers {
  protected readonly t = inject(I18n).t;
  protected readonly people = PEOPLE;
}
