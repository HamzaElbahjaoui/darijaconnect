import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Icon, Topbar } from './ui';

interface Service {
  id: string;
  nameFr: string;
  nameAr: string;
}

@Component({
  selector: 'app-home',
  imports: [Icon, RouterLink, Topbar],
  template: `
    <app-topbar />
    <main>
      <section class="hero">
        <div class="hero-text">
          <h1><span lang="ar" dir="rtl">سوّل بالدارجة، وخد الجواب من المصدر.</span></h1>
          <p class="lead">
            CNIE, permis, train, autoroute : posez votre question comme vous parlez.
            DarijaConnect répond en darija, en arabe ou en français, avec le lien de la page officielle.
          </p>
          <form class="ask" (submit)="$event.preventDefault(); ask(question.value)">
            <input #question dir="auto" maxlength="1000" aria-label="Votre question" placeholder="شنو خاصني باش نجدد البطاقة؟" />
            <button type="submit" class="btn">Demander</button>
          </form>
          <p class="hint">Gratuit et sans compte. Sans compte, rien n’est enregistré.</p>
        </div>
        <div class="door" aria-hidden="true">
          <div class="door-inside">
            <p class="bubble user" dir="rtl">شحال الثمن ديال البطاقة الوطنية؟</p>
            <div class="bubble">
              <p dir="rtl">75 درهم للكبار واللي عندهم 12 عام ولا كثر، و50 درهم للي قل من 12 عام.</p>
              <span class="cite"><app-icon name="link" /> DGSN, cnie.ma</span>
            </div>
          </div>
        </div>
      </section>

      <section class="block">
        <h2>Demandez, le chat s’occupe de chercher</h2>
        <div class="services">
          @for (service of services(); track service.id) {
            <button type="button" (click)="ask(examples[service.id] ?? 'Comment faire pour : ' + service.nameFr + ' ?')">
              <strong>{{ service.nameFr }}</strong>
              <span lang="ar" dir="rtl">{{ service.nameAr }}</span>
            </button>
          } @empty {
            <p>La liste des services ne s’affiche pas. Vous pouvez quand même <a routerLink="/chat">ouvrir le chat</a>.</p>
          }
        </div>
        <p class="note">Quand aucune page officielle n’est encore dans notre base, le chat le dit et vous envoie vers le bon site.</p>
      </section>

      <section class="band">
        <div class="block two">
          <div>
            <h2>Écrivez, ou parlez</h2>
            <p>Dictez votre question : le texte s’écrit pendant que vous parlez, en lettres arabes ou latines. Corrigez-le, puis envoyez.</p>
            <p dir="auto" class="sample">fin nchri tiki dyal tran ?</p>
            <p dir="auto" class="sample">فين نشري التيكي ديال التران؟</p>
          </div>
          <div>
            <h2>Vos discussions restent à vous</h2>
            <p>Avec un compte, votre historique est chiffré et visible par vous seul dans l’application. Un numéro de CIN écrit par erreur est masqué avant l’envoi.</p>
            <a routerLink="/confidentialite">Lire ce que nous gardons, et ce que nous ne gardons pas</a>
          </div>
        </div>
      </section>
    </main>
    <footer class="footer">
      <p>Prototype académique EMSI, sans lien avec une administration. Vérifiez toujours sur le site officiel.</p>
      <a routerLink="/confidentialite">Confidentialité</a>
    </footer>
  `,
})
export class Home {
  private readonly router = inject(Router);
  protected readonly services = signal<Service[]>([]);
  protected readonly examples: Record<string, string | undefined> = {
    cin: 'شنو خاصني باش نجدد البطاقة الوطنية؟',
    cnss: 'Comment déclarer un salarié à la CNSS ?',
    transport: 'chhal taman dyal carte navette casablanca rabat ?',
    permis_vehicule: 'كيفاش نجدد البيرمي ديالي؟',
    autoroute: 'Où acheter un Pass Jawaz ?',
  };

  constructor() {
    inject(HttpClient)
      .get<{ covered: Service[]; orientation: Service[] }>('/api/services')
      .subscribe({ next: (r) => this.services.set([...r.covered, ...r.orientation]), error: () => undefined });
  }

  // La question passe par l'état de navigation : elle n'apparaît ni dans l'adresse ni dans l'historique du navigateur.
  ask(question: string): void {
    this.router.navigate(['/chat'], { state: { question: question.trim() } });
  }
}
