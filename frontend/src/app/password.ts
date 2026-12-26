import { Component, inject, input, signal } from '@angular/core';
import { I18n } from './i18n';
import { Icon } from './ui';

// Champ de mot de passe, avec un bouton pour le relire : utile sur un clavier de téléphone.
@Component({
  selector: 'app-password',
  imports: [Icon],
  template: `
    <label>
      {{ label() }}
      <span class="secret">
        <input [name]="name()" [type]="shown() ? 'text' : 'password'" required [minLength]="fresh() ? 8 : 1" maxlength="128" dir="ltr"
          autocapitalize="off" spellcheck="false" [autocomplete]="fresh() ? 'new-password' : 'current-password'" />
        <button type="button" class="icon" [attr.aria-pressed]="shown()" [attr.aria-label]="t(shown() ? 'hidePassword' : 'showPassword')" [title]="t(shown() ? 'hidePassword' : 'showPassword')" (click)="shown.set(!shown())">
          <app-icon [name]="shown() ? 'eyeOff' : 'eye'" />
        </button>
      </span>
    </label>
    @if (fresh()) { <p class="hint">{{ t('passwordHint') }}</p> }
  `,
})
export class PasswordField {
  protected readonly t = inject(I18n).t;
  protected readonly shown = signal(false);
  readonly name = input('password');
  readonly label = input.required<string>();
  // Vrai : la personne choisit un nouveau mot de passe.
  readonly fresh = input(false);
}
