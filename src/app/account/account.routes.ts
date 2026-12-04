import { Routes } from '@angular/router';
import { clientGuard } from '../core/auth/auth.guards';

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
      {
        path: 'enderecos',
        title: 'Endereços',
        canActivate: [clientGuard],
        loadComponent: () => import('./addresses.page').then((module) => module.AddressesPage),
      },
      {
        path: 'telefones',
        title: 'Telefones',
        canActivate: [clientGuard],
        loadComponent: () => import('./phones.page').then((module) => module.PhonesPage),
      },
      {
        path: 'pagamentos',
        title: 'Formas de pagamento',
        canActivate: [clientGuard],
        loadComponent: () =>
          import('./payment-methods.page').then((module) => module.PaymentMethodsPage),
      },
      {
        path: 'favoritos',
        title: 'Favoritos',
        canActivate: [clientGuard],
        loadComponent: () => import('./favorites.page').then((module) => module.FavoritesPage),
      },
    ],
  },
];
