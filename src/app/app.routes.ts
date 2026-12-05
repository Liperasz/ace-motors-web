import { Routes } from '@angular/router';
import { adminGuard, authGuard, clientGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    data: { footer: 'full' },
    loadChildren: () =>
      import('./showcase/showcase.routes').then((module) => module.SHOWCASE_ROUTES),
  },
  {
    path: 'colecao',
    title: 'Coleção',
    data: { footer: 'full' },
    loadChildren: () => import('./catalog/catalog.routes').then((module) => module.CATALOG_ROUTES),
  },
  {
    path: 'colecao/:id',
    data: { footer: 'full' },
    loadChildren: () => import('./product/product.routes').then((module) => module.PRODUCT_ROUTES),
  },
  {
    path: 'entrar',
    loadChildren: () => import('./auth/auth.routes').then((module) => module.AUTH_ROUTES),
  },
  {
    path: 'cadastro',
    title: 'Criar conta',
    loadComponent: () => import('./auth/register.page').then((module) => module.RegisterPage),
  },
  {
    // o cadastro leva até aqui com o e-mail na url, para a tela sobreviver a um F5
    path: 'verificar-email',
    title: 'Confirme seu e-mail',
    loadComponent: () =>
      import('./auth/verify-email.page').then((module) => module.VerifyEmailPage),
  },
  {
    path: 'esqueci-a-senha',
    title: 'Recuperar senha',
    loadComponent: () =>
      import('./auth/forgot-password.page').then((module) => module.ForgotPasswordPage),
  },
  {
    // caminho fixo: o e-mail da api aponta para <FRONTEND_URL>/reset-password?token=
    path: 'reset-password',
    title: 'Nova senha',
    loadComponent: () =>
      import('./auth/reset-password.page').then((module) => module.ResetPasswordPage),
  },
  {
    path: 'carrinho',
    title: 'Carrinho',
    canActivate: [clientGuard],
    loadChildren: () => import('./cart/cart.routes').then((module) => module.CART_ROUTES),
  },
  {
    path: 'finalizar-compra',
    title: 'Finalizar compra',
    canActivate: [clientGuard],
    loadChildren: () =>
      import('./checkout/checkout.routes').then((module) => module.CHECKOUT_ROUTES),
  },
  {
    path: 'pedidos',
    canActivate: [clientGuard],
    loadChildren: () => import('./orders/orders.routes').then((module) => module.ORDERS_ROUTES),
  },
  {
    path: 'conta',
    canActivate: [authGuard],
    loadChildren: () => import('./account/account.routes').then((module) => module.ACCOUNT_ROUTES),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadChildren: () => import('./admin/admin.routes').then((module) => module.ADMIN_ROUTES),
  },
  {
    path: 'nao-autorizado',
    title: 'Área reservada',
    loadComponent: () =>
      import('./core/pages/not-authorized.page').then((module) => module.NotAuthorizedPage),
  },
  {
    path: 'pagina-nao-encontrada',
    title: 'Página não encontrada',
    loadComponent: () =>
      import('./core/pages/not-found.page').then((module) => module.NotFoundPage),
  },
  { path: '**', redirectTo: 'pagina-nao-encontrada' },
];
