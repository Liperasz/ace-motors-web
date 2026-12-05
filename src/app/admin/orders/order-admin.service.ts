import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Page } from '../../core/api/api.models';
import { apiUrl } from '../../core/api/api-url';
import { Order, OrderStatus, OrderSummary, Payment } from '../../orders/orders.models';
import { OrderStatusChangeAdmin, OrderStatusRequest } from '../admin.models';
import { adminParams } from '../shared/admin-params';

// os pagamentos de um pedido são poucos; pedimos todos de uma vez, como no checkout do cliente
const MAX_PAGE_SIZE = 2000;

/** Filtros da listagem de pedidos no painel; `from` e `to` são datas `yyyy-MM-dd`. */
export interface AdminOrderFilter {
  status?: OrderStatus;
  clientId?: number;
  from?: string;
  to?: string;
}

/** Pedidos no painel: busca, detalhe, status, histórico e confirmação do PIX. */
@Injectable({ providedIn: 'root' })
export class OrderAdminService {
  private readonly http = inject(HttpClient);

  search(filter: AdminOrderFilter, page: number, size = 20): Observable<Page<OrderSummary>> {
    const params = adminParams({
      ...filter,
      sort: 'createdAt,desc',
      page,
      size,
    });

    return this.http.get<Page<OrderSummary>>(apiUrl('/orders'), { params });
  }

  get(id: number): Observable<Order> {
    return this.http.get<Order>(apiUrl(`/orders/${id}`));
  }

  changeStatus(id: number, body: OrderStatusRequest): Observable<Order> {
    return this.http.put<Order>(apiUrl(`/orders/${id}/status`), body);
  }

  history(id: number, page = 0, size = 20): Observable<Page<OrderStatusChangeAdmin>> {
    const params = adminParams({ page, size });

    return this.http.get<Page<OrderStatusChangeAdmin>>(apiUrl(`/orders/${id}/status-history`), {
      params,
    });
  }

  payments(orderId: number): Observable<Payment[]> {
    return this.http
      .get<Page<Payment>>(apiUrl(`/orders/${orderId}/payments`), {
        params: { size: MAX_PAGE_SIZE },
      })
      .pipe(map((response) => response.content));
  }

  confirmPayment(paymentId: number): Observable<Payment> {
    return this.http.post<Payment>(apiUrl(`/payments/${paymentId}/confirm`), null);
  }
}
