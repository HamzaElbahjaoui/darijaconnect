import { Component, effect, inject } from '@angular/core';
import { Router, RouterOutlet, TitleStrategy } from '@angular/router';
import { ViewportScroller } from '@angular/common';
import { I18n } from './i18n';
import { Mascot } from './mascot';
import { Theme } from './theme';

@Component({
  selector: 'app-root',
  imports: [Mascot, RouterOutlet],
  template: `
    <router-outlet />
    @defer (on idle) { <app-mascot /> }
  `,
})
export class App {
  constructor() {
    inject(Theme);
    // Les liens vers une section laissent la place à la barre du haut, qui reste visible.
    inject(ViewportScroller).setOffset([0, 88]);
    const i18n = inject(I18n);
    const titles = inject(TitleStrategy);
    const router = inject(Router);
    effect(() => {
      i18n.locale();
      titles.updateTitle(router.routerState.snapshot);
    });
  }
}
