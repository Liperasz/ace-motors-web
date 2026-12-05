import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { allPermissionsGuard, permissionGuard } from '../core/auth/auth.guards';
import { visibleAdminSections } from './admin.models';
import { unsavedChangesGuard } from './shared/unsaved-changes.guard';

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
        path: 'painel',
        title: 'Painel',
        canActivate: [permissionGuard],
        data: { roles: ['ROLE_VIEW_REPORTS'] },
        // o Chart.js só entra no chunk do painel
        loadComponent: () =>
          import('./dashboard/dashboard.page').then((module) => module.DashboardPage),
      },
      {
        path: 'produtos',
        title: 'Produtos',
        // qualquer administrador vê a lista, então não há permissionGuard aqui
        loadComponent: () =>
          import('./products/products.page').then((module) => module.ProductsPage),
      },
      {
        path: 'produtos/novo',
        title: 'Novo produto',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { roles: ['ROLE_REGISTER_PRODUCT'] },
        loadComponent: () =>
          import('./products/product-form.page').then((module) => module.ProductFormPage),
      },
      {
        path: 'produtos/:id',
        title: 'Editar produto',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { roles: ['ROLE_REGISTER_PRODUCT'] },
        loadComponent: () =>
          import('./products/product-form.page').then((module) => module.ProductFormPage),
      },
      {
        path: 'categorias',
        title: 'Categorias',
        // qualquer administrador vê a lista, então não há permissionGuard aqui
        loadComponent: () =>
          import('./categories/categories.page').then((module) => module.CategoriesPage),
      },
      {
        path: 'categorias/nova',
        title: 'Nova categoria',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { roles: ['ROLE_REGISTER_CATEGORY'] },
        loadComponent: () =>
          import('./categories/category-form.page').then((module) => module.CategoryFormPage),
      },
      {
        path: 'categorias/:id',
        title: 'Editar categoria',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { roles: ['ROLE_REGISTER_CATEGORY'] },
        loadComponent: () =>
          import('./categories/category-form.page').then((module) => module.CategoryFormPage),
      },
      {
        path: 'clientes',
        title: 'Clientes',
        canActivate: [permissionGuard],
        data: { roles: ['ROLE_SEARCH_CLIENT'] },
        loadComponent: () => import('./clients/clients.page').then((module) => module.ClientsPage),
      },
      {
        path: 'clientes/:id',
        title: 'Cliente',
        canActivate: [permissionGuard],
        data: { roles: ['ROLE_SEARCH_CLIENT'] },
        loadComponent: () =>
          import('./clients/client-detail.page').then((module) => module.ClientDetailPage),
      },
      {
        path: 'pedidos',
        title: 'Pedidos',
        canActivate: [permissionGuard],
        data: { roles: ['ROLE_SEARCH_ORDER'] },
        loadComponent: () => import('./orders/orders.page').then((module) => module.OrdersPage),
      },
      {
        path: 'pedidos/:id',
        title: 'Pedido',
        canActivate: [permissionGuard],
        data: { roles: ['ROLE_SEARCH_ORDER'] },
        loadComponent: () =>
          import('./orders/order-detail.page').then((module) => module.OrderDetailPage),
      },
      {
        path: 'cupons',
        title: 'Cupons',
        canActivate: [permissionGuard],
        data: { roles: ['ROLE_SEARCH_COUPON'] },
        loadComponent: () => import('./coupons/coupons.page').then((module) => module.CouponsPage),
      },
      {
        path: 'cupons/novo',
        title: 'Novo cupom',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { roles: ['ROLE_REGISTER_COUPON'] },
        loadComponent: () =>
          import('./coupons/coupon-form.page').then((module) => module.CouponFormPage),
      },
      {
        path: 'cupons/:id',
        title: 'Editar cupom',
        canActivate: [permissionGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { roles: ['ROLE_REGISTER_COUPON'] },
        loadComponent: () =>
          import('./coupons/coupon-form.page').then((module) => module.CouponFormPage),
      },
      {
        path: 'avaliacoes',
        title: 'Avaliações',
        // qualquer administrador vê a moderação, então não há permissionGuard aqui
        loadComponent: () => import('./reviews/reviews.page').then((module) => module.ReviewsPage),
      },
      {
        path: 'administradores',
        title: 'Administradores',
        canActivate: [permissionGuard],
        data: { roles: ['ROLE_SEARCH_ADMINISTRATOR'] },
        loadComponent: () =>
          import('./administrators/administrators.page').then(
            (module) => module.AdministratorsPage,
          ),
      },
      {
        path: 'administradores/novo',
        title: 'Novo administrador',
        // o token precisa ter os dois papéis, não apenas um deles
        canActivate: [allPermissionsGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { roles: ['ROLE_SUPER_ADMINISTRATOR', 'ROLE_REGISTER_ADMINISTRATOR'] },
        loadComponent: () =>
          import('./administrators/administrator-form.page').then(
            (module) => module.AdministratorFormPage,
          ),
      },
      {
        path: 'administradores/:id',
        title: 'Editar administrador',
        canActivate: [allPermissionsGuard],
        canDeactivate: [unsavedChangesGuard],
        data: { roles: ['ROLE_SUPER_ADMINISTRATOR', 'ROLE_REGISTER_ADMINISTRATOR'] },
        loadComponent: () =>
          import('./administrators/administrator-form.page').then(
            (module) => module.AdministratorFormPage,
          ),
      },
      // as rotas de cada seção entram aqui, uma tarefa por vez
    ],
  },
];
