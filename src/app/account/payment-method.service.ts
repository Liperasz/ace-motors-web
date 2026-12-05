import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { fetchAllPages, MAX_PAGE_SIZE } from '../core/api/fetch-all-pages';
import { SavedPaymentMethod, SavedPaymentMethodRequest } from './account.models';

/** Formas de pagamento salvas do cliente logado. */
@Injectable({ providedIn: 'root' })
export class PaymentMethodService {
  private readonly http = inject(HttpClient);

  /** Uma página, em ordem estável por id (a tela da conta usa "Carregar mais"). */
  listPage(page: number, size: number): Observable<Page<SavedPaymentMethod>> {
    return this.http.get<Page<SavedPaymentMethod>>(apiUrl('/me/payment-methods'), {
      params: { page, size, sort: 'id,asc' },
    });
  }

  /** Todas as formas salvas, para o seletor de cartões do pagamento. */
  list(): Observable<SavedPaymentMethod[]> {
    return fetchAllPages((page) => this.listPage(page, MAX_PAGE_SIZE));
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
