import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { fetchAllPages, MAX_PAGE_SIZE } from '../core/api/fetch-all-pages';
import { Payment, PaymentRequest } from './orders.models';

/** Pagamentos de um pedido do cliente logado. */
@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly http = inject(HttpClient);

  pay(orderId: number, body: PaymentRequest): Observable<Payment> {
    return this.http.post<Payment>(apiUrl(`/me/orders/${orderId}/payments`), body);
  }

  /** Todos os pagamentos do pedido (mais novos primeiro): a tela precisa achar o PIX pendente. */
  list(orderId: number): Observable<Payment[]> {
    return fetchAllPages((page) =>
      this.http.get<Page<Payment>>(apiUrl(`/me/orders/${orderId}/payments`), {
        params: { page, size: MAX_PAGE_SIZE },
      }),
    );
  }

  cancelPix(id: number): Observable<Payment> {
    return this.http.post<Payment>(apiUrl(`/me/payments/${id}/cancel`), null);
  }
}
