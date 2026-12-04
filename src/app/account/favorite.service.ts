import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { Favorite } from './account.models';

const MAX_PAGE_SIZE = 2000;

/** Produtos favoritos do cliente logado. */
@Injectable({ providedIn: 'root' })
export class FavoriteService {
  private readonly http = inject(HttpClient);

  list(): Observable<Favorite[]> {
    return this.http
      .get<Page<Favorite>>(`${apiUrl('/me/favorites')}?size=${MAX_PAGE_SIZE}`)
      .pipe(map((response) => response.content));
  }

  add(productId: number): Observable<Favorite> {
    return this.http.post<Favorite>(apiUrl('/me/favorites'), { productId });
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl(`/me/favorites/${id}`));
  }
}
