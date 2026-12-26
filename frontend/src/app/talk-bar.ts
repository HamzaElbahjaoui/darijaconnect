import { Component, inject } from '@angular/core';
import { Guide } from './guide';
import { I18n } from './i18n';
import { Icon } from './ui';

// Remplace le champ de texte pendant une conversation à voix haute.
@Component({
  selector: 'app-talk-bar',
  imports: [Icon],
  template: `
    <button type="button" [class]="'star ' + guide.phase()" [attr.aria-label]="t(guide.phase())" (click)="guide.tap()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12.00,1.00 15.22,4.22 19.78,4.22 19.78,8.78 23.00,12.00 19.78,15.22 19.78,19.78 15.22,19.78 12.00,23.00 8.78,19.78 4.22,19.78 4.22,15.22 1.00,12.00 4.22,8.78 4.22,4.22 8.78,4.22" /></svg>
      <app-icon [name]="guide.phase() === 'speaking' ? 'sound' : 'mic'" />
    </button>
    <div class="talk-state">
      <strong role="status">{{ t(guide.phase()) }}</strong>
      @if (guide.heard()) { <p dir="auto">{{ guide.heard() }}</p> }
      @if (guide.problem()) { <p class="alert" role="alert">{{ guide.problem() }}</p> }
      @if (guide.voice.backup()) { <p class="hint">{{ t('backupVoice') }}</p> }
    </div>
    <div class="talk-options">
      <select [attr.aria-label]="t('dictationLang')" (change)="guide.tongue.set($any($event.target).value)">
        <option value="arabic" [selected]="guide.hears() === 'arabic'">الدارجة</option>
        <option value="french" [selected]="guide.hears() === 'french'">Français</option>
        <option value="english" [selected]="guide.hears() === 'english'">English</option>
      </select>
      <select [attr.aria-label]="t('voice')" (change)="guide.voice.gender.set($any($event.target).value)">
        <option value="f" [selected]="guide.voice.gender() === 'f'">{{ t('woman') }}</option>
        <option value="m" [selected]="guide.voice.gender() === 'm'">{{ t('man') }}</option>
      </select>
      <button type="button" class="btn ghost" (click)="guide.endTalk()">{{ t('endTalk') }}</button>
    </div>
  `,
})
export class TalkBar {
  protected readonly guide = inject(Guide);
  protected readonly t = inject(I18n).t;
}
