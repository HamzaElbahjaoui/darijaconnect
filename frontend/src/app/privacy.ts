import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Topbar } from './ui';

@Component({
  selector: 'app-privacy',
  imports: [RouterLink, Topbar],
  template: `
    <app-topbar />
    <main class="page prose">
      <h1>Confidentialité</h1>
      <h2>Sans compte</h2>
      <p>Aucune question ni réponse n’est enregistrée. La discussion disparaît quand vous fermez la page.</p>
      <h2>Avec un compte</h2>
      <p>Nous gardons votre adresse email, votre choix de recevoir ou non nos nouvelles, et vos discussions. Ni nom, ni photo, ni mot de passe, ni mesure d’audience.</p>
      <p>Un cookie garde votre connexion et un autre reconnaît ce navigateur, pour vous prévenir par email d’une connexion depuis un appareil inconnu.</p>
      <p>Les nouvelles sont envoyées seulement si vous les demandez, et chaque message a un lien pour se désabonner. Nos emails passent par Gmail.</p>
      <p>
        Les discussions sont chiffrées avant d’entrer dans la base et l’application ne les montre qu’à votre compte.
        La clé est sur notre serveur : ce n’est donc pas un chiffrement de bout en bout.
      </p>
      <h2>Ce qui sort de l’application</h2>
      <ul>
        <li>Votre question est envoyée à un fournisseur d’IA pour rédiger la réponse. Le nom du modèle utilisé est écrit sous la réponse. Avec les offres gratuites, le fournisseur (par exemple Google) peut utiliser ce contenu pour améliorer ses services.</li>
        <li>La dictée passe par le service vocal de votre navigateur (Google ou Microsoft), ou par Google si votre navigateur n’en a pas.</li>
        <li>La lecture à voix haute envoie le texte de la réponse à Google ou à Microsoft depuis notre serveur, ou utilise la voix de votre navigateur. Nous ne gardons ni le texte lu, ni le son.</li>
        <li>Les numéros de CIN et les longues suites de chiffres écrits dans une question sont masqués avant l’envoi. Ce filtre peut se tromper, et il ne s’applique pas à la voix.</li>
      </ul>
      <p><strong>N’écrivez et ne dictez aucune information personnelle.</strong></p>
      <h2>Supprimer</h2>
      <p>Dans <a routerLink="/connexion">Mon compte</a>, vous pouvez effacer votre historique ou votre compte. L’effacement est immédiat dans l’application.</p>
    </main>
  `,
})
export class Privacy {}
