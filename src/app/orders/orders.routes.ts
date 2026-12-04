import { Routes } from '@angular/router';

export const ORDERS_ROUTES: Routes = [
  {
    path: '',
    title: 'Pedidos',
    loadComponent: () => import('./orders.page').then((module) => module.OrdersPage),
  },
  {
    path: ':id',
    title: 'Pedido',
    loadComponent: () => import('./order-detail.page').then((module) => module.OrderDetailPage),
  },
];
