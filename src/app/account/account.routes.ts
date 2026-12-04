import { Routes } from '@angular/router';

export const ACCOUNT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./account.page').then((module) => module.AccountPage),
    children: [
      {
        path: '',
        title: 'Minha conta',
        loadComponent: () => import('./profile.page').then((module) => module.ProfilePage),
      },
    ],
  },
];
