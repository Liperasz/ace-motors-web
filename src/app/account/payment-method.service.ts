import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { SavedPaymentMethod, SavedPaymentMethodRequest } from './account.models';

const MAX_PAGE_SIZE = 2000;

/** Formas de pagamento salvas do cliente logado. */
@Injectable({ providedIn: 'root' })
export class PaymentMethodService {
  private readonly http = inject(HttpClient);

  list(): Observable<SavedPaymentMethod[]> {
    return this.http
      .get<Page<SavedPaymentMethod>>(`${apiUrl('/me/payment-methods')}?size=${MAX_PAGE_SIZE}`)
      .pipe(map((response) => response.content));
  }

  create(body: SavedPaymentMethodRequest): Observable<SavedPaymentMethod> {
    return this.http.post<SavedPaymentMethod>(apiUrl('/me/payment-methods'), body);
  }

  rename(id: number, nickname: string): Observable<SavedPaymentMethod> {
    return this.http.put<SavedPaymentMethod>(apiUrl(`/me/payment-methods/${id}`), { nickname });
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl(`/me/payment-methods/${id}`));
  }
}
