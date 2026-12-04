import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { PublicReview } from '../catalog/catalog.models';
import { Review, ReviewableItem, ReviewRequest } from './orders.models';

/** Avaliações feitas pelo cliente sobre itens de pedido entregues. */
@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly http = inject(HttpClient);

  // avaliação pública (sem autenticação), usada para preencher a edição
  get(id: number): Observable<PublicReview> {
    return this.http.get<PublicReview>(apiUrl(`/reviews/${id}`));
  }

  create(orderItemId: number, body: ReviewRequest): Observable<Review> {
    return this.http.post<Review>(apiUrl(`/me/order-items/${orderItemId}/review`), body);
  }

  update(id: number, body: ReviewRequest): Observable<Review> {
    return this.http.put<Review>(apiUrl(`/me/reviews/${id}`), body);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl(`/me/reviews/${id}`));
  }

  // sem produto, traz todos os itens pendentes; lista vazia quer dizer que não há nada a avaliar
  reviewable(productId?: number): Observable<ReviewableItem[]> {
    const url = apiUrl('/me/order-items/reviewable');

    if (productId === undefined) {
      return this.http.get<ReviewableItem[]>(url);
    }

    return this.http.get<ReviewableItem[]>(`${url}?productId=${productId}`);
  }
}
