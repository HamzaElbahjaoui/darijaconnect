import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Account } from './account';
import { Chat } from './chat';

async function setup<T>(component: new () => T, user: object | null = null) {
  await TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
  }).compileComponents();
  const fixture = TestBed.createComponent(component);
  const http = TestBed.inject(HttpTestingController);
  http.expectOne('/api/auth/me').flush({ user, googleClientId: null });
  http.match('/api/models').forEach((r) =>
    r.flush([
      { id: 'gemini:a', label: 'Modèle A', level: 'faible', recommended: true },
      { id: 'gemini:b', label: 'Modèle B', level: 'eleve' },
    ]),
  );
  await fixture.whenStable();
  return { fixture, http, el: fixture.nativeElement as HTMLElement };
}

describe('Chat', () => {
  it('range les modèles par consommation, sous le champ de texte', async () => {
    const { el } = await setup(Chat);

    expect([...el.querySelectorAll('.composer optgroup')].map((g) => g.getAttribute('label'))).toEqual([
      'Consommation faible (rapide)',
      'Consommation élevée (lent)',
    ]);
  });

  it('affiche la question masquée, la réponse et ses liens officiels', async () => {
    const { fixture, http, el } = await setup(Chat);

    fixture.componentInstance.send('AB123456');
    http.expectOne('/api/chat').flush({
      answer: 'Réponse',
      question: '[CIN masquée]',
      masked: true,
      kind: 'sourced',
      sources: [{ title: 'CNIE', url: 'https://www.cnie.ma' }],
    });
    await fixture.whenStable();

    const text = el.querySelector('main')!.textContent;
    expect(text).toContain('[CIN masquée]');
    expect(text).toContain('Réponse');
    expect(text).not.toContain('AB123456');
    expect(el.querySelector<HTMLAnchorElement>('.sources a')!.href).toBe('https://www.cnie.ma/');
    // Sans compte, aucune demande d'historique.
    http.expectNone('/api/conversations');
  });

  it('affiche une réponse en darija en lettres latines à la demande', async () => {
    const { fixture, http, el } = await setup(Chat);

    fixture.componentInstance.send('wach');
    http.expectOne('/api/chat').flush({ answer: 'واش', question: 'wach', masked: false, kind: 'answer', sources: [] });
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('.actions button')!.click();
    await fixture.whenStable();

    expect(el.querySelector('article p')!.textContent).toBe('wach');
  });

  it('liste les discussions d’un compte et poursuit la bonne', async () => {
    const { fixture, http, el } = await setup(Chat, { email: 'a@b.ma', admin: false });
    http.expectOne('/api/conversations').flush([{ id: 'c1', title: 'Permis', updated: '2026-12-26' }]);
    await fixture.whenStable();

    el.querySelector<HTMLButtonElement>('.conversation button')!.click();
    http.expectOne('/api/conversations/c1').flush([{ role: 'user', text: 'Avant' }]);
    fixture.componentInstance.send('Suite');

    expect(http.expectOne('/api/chat').request.body.conversationId).toBe('c1');
  });
});

describe('Account', () => {
  it('demande l’email puis le code', async () => {
    const { fixture, http, el } = await setup(Account);

    const done = fixture.componentInstance.send('a@b.ma');
    http.expectOne('/api/auth/code').flush(null);
    await done;
    await fixture.whenStable();

    expect(el.textContent).toContain('a@b.ma');
    expect(el.querySelector('input.code')).not.toBeNull();
  });
});
