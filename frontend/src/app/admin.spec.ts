import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Admin } from './admin';
import { AdminUsers } from './admin-users';
import { Session } from './session';

describe('Admin', () => {
  it('montre d’abord les thèmes sans source', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const page = TestBed.createComponent(Admin);
    const link = (refuses: boolean) => [{ title: 'Site', url: 'https://exemple.ma', refuses }];
    TestBed.inject(HttpTestingController)
      .expectOne('/api/admin/documents')
      .flush({
        documents: [{ id: 1, topic: 'cin', url: 'https://exemple.ma', title: 'CNIE', organism: 'DGSN', method: 'auto', date: '', passages: 1 }],
        topics: [
          { id: 'cin', nameFr: 'Carte nationale', links: link(false) },
          { id: 'cnss', nameFr: 'CNSS', links: link(true) },
        ],
      });
    page.detectChanges();
    const element = page.nativeElement as HTMLElement;
    const rows = [...element.querySelector('table')!.querySelectorAll('tbody tr')].map((r) => r.textContent);
    expect(element.textContent).toContain('Thèmes avec sources : 1 sur 2');
    expect(rows[0]).toContain('CNSS');
    expect(rows[0]).toContain('Aucune');
    expect(rows[0]).toContain('refuse la collecte');
    expect(rows[1]).toContain('1 document(s)');
  });

  it.each([true, false])('réserve la gestion des comptes au propriétaire (%s)', (owner) => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    TestBed.inject(Session).user.set({ email: 'chef@b.ma', admin: true, owner });
    const page = TestBed.createComponent(AdminUsers);
    const person = { created: '2026-12-20', seen: null, online: false, blocked: false, name: '' };
    TestBed.inject(HttpTestingController)
      .expectOne('/api/admin/users')
      .flush({
        total: 2,
        pending: ['binome@b.ma'],
        users: [
          { ...person, id: '1', email: 'chef@b.ma', role: 'owner' },
          { ...person, id: '2', email: 'sara@b.ma', role: 'user', online: true },
        ],
      });
    page.detectChanges();
    const element = page.nativeElement as HTMLElement;
    expect(element.textContent).toContain('2 inscrit(s), 1 en ligne');
    expect(element.textContent).toContain('binome@b.ma');
    const buttons = [...element.querySelectorAll('table button')].map((b) => b.textContent!.trim());
    expect(buttons).toEqual(owner ? ['Nommer admin', 'Bloquer', 'Supprimer', 'Retirer admin'] : []);
    expect(!!element.querySelector('form')).toBe(owner);
  });
});
