import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { visibleAdminSections } from './admin.models';

/** Destino de `/admin`: a primeira seção que o administrador pode ver. */
export function adminHomeRedirect(): string {
  const authService = inject(AuthService);
  const [first] = visibleAdminSections((...roles) => authService.hasPermission(...roles));

  return `/admin/${first.path}`;
}

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./admin-shell.component').then((module) => module.AdminShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: adminHomeRedirect },
      {
        path: 'produtos',
        title: 'Produtos',
        // qualquer administrador vê a lista, então não há permissionGuard aqui
        loadComponent: () =>
          import('./products/products.page').then((module) => module.ProductsPage),
      },
      // as rotas de cada seção entram aqui, uma tarefa por vez
    ],
  },
];
