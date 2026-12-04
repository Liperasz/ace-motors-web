import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { CheckoutRequest, Order, OrderStatusChange, OrderSummary } from './orders.models';

/** Pedidos do cliente logado: listagem, detalhe, linha do tempo e ações. */
@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  list(page: number, size = 10): Observable<Page<OrderSummary>> {
    return this.http.get<Page<OrderSummary>>(
      `${apiUrl('/me/orders')}?page=${page}&size=${size}&sort=createdAt,desc`,
    );
  }

  get(id: number): Observable<Order> {
    return this.http.get<Order>(apiUrl(`/me/orders/${id}`));
  }

  history(id: number): Observable<OrderStatusChange[]> {
    return this.http.get<OrderStatusChange[]>(apiUrl(`/me/orders/${id}/status-history`));
  }

  checkout(body: CheckoutRequest): Observable<Order> {
    return this.http.post<Order>(apiUrl('/me/orders'), body);
  }

  cancel(id: number): Observable<Order> {
    return this.http.post<Order>(apiUrl(`/me/orders/${id}/cancel`), null);
  }

  requestReturn(id: number, reason: string): Observable<Order> {
    return this.http.post<Order>(apiUrl(`/me/orders/${id}/return`), { reason });
  }
}
