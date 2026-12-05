import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ProductReviews } from '../../catalog/catalog.models';
import { apiUrl } from '../../core/api/api-url';
import { adminParams } from '../shared/admin-params';

/** Avaliações no painel: leitura por produto e moderação (exclusão com motivo). */
@Injectable({ providedIn: 'root' })
export class ReviewAdminService {
  private readonly http = inject(HttpClient);

  forProduct(productId: number, page: number, size = 20): Observable<ProductReviews> {
    const params = adminParams({ sort: 'createdAt,desc', page, size });

    return this.http.get<ProductReviews>(apiUrl(`/products/${productId}/reviews`), { params });
  }

  // o motivo vai no corpo do DELETE, por isso o HttpClient precisa do `body` explícito
  remove(id: number, reason: string): Observable<void> {
    return this.http.delete<void>(apiUrl(`/reviews/${id}`), { body: { reason } });
  }
}
