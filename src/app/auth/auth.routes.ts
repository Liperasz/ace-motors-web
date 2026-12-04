import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  {
    path: '',
    title: 'Entrar',
    loadComponent: () => import('./login.page').then((module) => module.LoginPage),
  },
];
