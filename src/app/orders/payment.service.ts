import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { Payment, PaymentRequest } from './orders.models';

const MAX_PAGE_SIZE = 2000;

/** Pagamentos de um pedido do cliente logado. */
@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly http = inject(HttpClient);

  pay(orderId: number, body: PaymentRequest): Observable<Payment> {
    return this.http.post<Payment>(apiUrl(`/me/orders/${orderId}/payments`), body);
  }

  list(orderId: number): Observable<Payment[]> {
    return this.http
      .get<Page<Payment>>(`${apiUrl(`/me/orders/${orderId}/payments`)}?size=${MAX_PAGE_SIZE}`)
      .pipe(map((response) => response.content));
  }

  cancelPix(id: number): Observable<Payment> {
    return this.http.post<Payment>(apiUrl(`/me/payments/${id}/cancel`), null);
  }
}
