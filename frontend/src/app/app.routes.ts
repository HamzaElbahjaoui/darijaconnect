import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { Session } from './session';

// Confort d'affichage seulement : c'est le serveur qui refuse l'accès aux données.
const adminOnly = async () => {
  const router = inject(Router);
  const user = await inject(Session).ready;
  return user?.admin || router.parseUrl('/connexion');
};

export const routes: Routes = [
  { path: '', loadComponent: () => import('./home').then((m) => m.Home) },
  { path: 'chat', title: 'Chat · DarijaConnect', loadComponent: () => import('./chat').then((m) => m.Chat) },
  { path: 'connexion', title: 'Mon compte · DarijaConnect', loadComponent: () => import('./account').then((m) => m.Account) },
  { path: 'confidentialite', title: 'Confidentialité · DarijaConnect', loadComponent: () => import('./privacy').then((m) => m.Privacy) },
  { path: 'desabonnement', title: 'Se désabonner · DarijaConnect', loadComponent: () => import('./unsubscribe').then((m) => m.Unsubscribe) },
  {
    path: 'admin',
    title: 'Administration · DarijaConnect',
    canActivate: [adminOnly],
    loadComponent: () => import('./admin').then((m) => m.Admin),
  },
  { path: '**', redirectTo: '' },
];
