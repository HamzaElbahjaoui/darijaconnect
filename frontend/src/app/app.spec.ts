import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

async function setup() {
  await TestBed.configureTestingModule({
    imports: [App],
    providers: [provideHttpClient(), provideHttpClientTesting()],
  }).compileComponents();
  const fixture = TestBed.createComponent(App);
  const http = TestBed.inject(HttpTestingController);
  http.expectOne('/api/models').flush([]);
  http.expectOne('/api/services').flush({
    covered: [{ id: 'cin', nameFr: 'Carte nationale (CNIE)', nameAr: 'البطاقة الوطنية' }],
    orientation: [{ id: 'passeport', nameFr: 'Passeport', nameAr: 'جواز السفر' }],
  });
  await fixture.whenStable();
  return { fixture, http, el: fixture.nativeElement as HTMLElement };
}

describe('App', () => {
  it('affiche les services sur l’écran d’accueil', async () => {
    const { el } = await setup();

    expect(el.querySelector('.welcome')!.textContent).toContain('Carte nationale (CNIE)');
    expect(el.querySelector('.chips')!.textContent).toContain('Passeport');
  });

  it('affiche la question masquée, la réponse et ses liens officiels', async () => {
    const { fixture, http, el } = await setup();

    fixture.componentInstance.send('AB123456');
    http.expectOne('/api/chat').flush({
      answer: 'Réponse',
      question: '[CIN masquée]',
      masked: true,
      kind: 'answer',
      sources: [{ title: 'CNIE', url: 'https://www.cnie.ma' }],
    });
    await fixture.whenStable();

    const text = el.querySelector('main')!.textContent;
    expect(text).toContain('[CIN masquée]');
    expect(text).toContain('Réponse');
    expect(text).not.toContain('AB123456');
    expect(el.querySelector<HTMLAnchorElement>('.sources a')!.href).toBe('https://www.cnie.ma/');
  });

  it('affiche une réponse en darija en lettres latines à la demande', async () => {
    const { fixture, http, el } = await setup();

    fixture.componentInstance.send('wach');
    http.expectOne('/api/chat').flush({ answer: 'واش', question: 'wach', masked: false, kind: 'answer', sources: [] });
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('button.link')!.click();
    await fixture.whenStable();

    expect(el.querySelector('article p')!.textContent).toBe('wach');
  });
});
