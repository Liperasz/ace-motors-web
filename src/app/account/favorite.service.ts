import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { fetchAllPages, MAX_PAGE_SIZE } from '../core/api/fetch-all-pages';
import { AuthService } from '../core/auth/auth.service';
import { Favorite } from './account.models';

/** Produtos favoritos do cliente logado, com os ids em cache para os botões de guardar. */
@Injectable({ providedIn: 'root' })
export class FavoriteService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly idsState = signal<Map<number, number>>(new Map());
  private readonly userId = computed(() => this.auth.profile()?.id ?? null);
  private requested = false;

  /** Id do produto para id do favorito. */
  readonly ids = this.idsState.asReadonly();

  constructor() {
    // esquece o cache ao sair ou trocar de pessoa
    effect(() => {
      this.userId();

      untracked(() => {
        this.requested = false;
        this.idsState.set(new Map());
      });
    });
  }

  /** Carrega os ids uma única vez por sessão. */
  ensureLoaded(): void {
    if (this.requested) {
      return;
    }

    this.requested = true;

    // o mapa de ids precisa estar completo, independente da página mostrada na conta
    fetchAllPages((page) => this.fetchPage(page, MAX_PAGE_SIZE)).subscribe({
      next: (favorites) =>
        this.idsState.set(new Map(favorites.map((favorite) => [favorite.product.id, favorite.id]))),
      error: () => (this.requested = false),
    });
  }

  /** Uma página de favoritos, do mais recente para o mais antigo. */
  list(page: number, size: number): Observable<Page<Favorite>> {
    return this.fetchPage(page, size);
  }

  private fetchPage(page: number, size: number): Observable<Page<Favorite>> {
    return this.http.get<Page<Favorite>>(
      `${apiUrl('/me/favorites')}?page=${page}&size=${size}&sort=createdAt,desc`,
    );
  }

  add(productId: number): Observable<Favorite> {
    return this.http.post<Favorite>(apiUrl('/me/favorites'), { productId }).pipe(
      tap((favorite) => {
        this.idsState.update((ids) => new Map(ids).set(productId, favorite.id));
      }),
    );
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl(`/me/favorites/${id}`)).pipe(
      tap(() => {
        this.idsState.update(
          (ids) => new Map([...ids].filter(([, favoriteId]) => favoriteId !== id)),
        );
      }),
    );
  }
}
