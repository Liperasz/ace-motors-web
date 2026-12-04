import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../core/api/api-url';

/** Acesso ao carrinho da pessoa autenticada (o Plano 2 amplia este serviço). */
@Injectable({ providedIn: 'root' })
export class CartApiService {
  private readonly http = inject(HttpClient);

  addItem(productId: number, quantity = 1): Observable<unknown> {
    return this.http.post(apiUrl('/me/cart/items'), { productId, quantity });
  }
}
