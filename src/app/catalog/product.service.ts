import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import {
  Product,
  ProductFilter,
  ProductImage,
  ProductReviews,
  ProductSummary,
} from './catalog.models';

/** Quantos veículos de cada tipo o corredor da home mostra. */
export const SHOWCASE_SIZE = 10;

/** Imagem de capa: `coverImageUrl` ou a primeira da galeria. */
export function coverOf(product: Product | ProductSummary): string | null {
  if ('coverImageUrl' in product) {
    return product.coverImageUrl;
  }

  return galleryOf(product)[0]?.url ?? null;
}

/** Galeria do produto ordenada pela posição. */
export function galleryOf(product: Product): ProductImage[] {
  return [...product.images].sort((a, b) => a.position - b.position);
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);

  search(filter: ProductFilter, page: number, size = 12): Observable<Page<ProductSummary>> {
    const categoryIds = [filter.typeId, filter.technologyId].filter((id) => id !== undefined);
    const query = this.query([
      ...this.filterParams(filter),
      ...categoryIds.map((id) => ['categoryId', id]),
      'summary',
      ['page', page],
      ['size', size],
    ]);

    return this.http.get<Page<ProductSummary>>(`${apiUrl('/products')}?${query}`);
  }

  get(id: number): Observable<Product> {
    return this.http.get<Product>(apiUrl(`/products/${id}`));
  }

  /** Os veículos mais caros de um tipo, no formato completo, para o corredor (vitrine, não o catálogo). */
  showcase(typeId: number, size = SHOWCASE_SIZE): Observable<Product[]> {
    return this.http
      .get<Page<Product>>(
        `${apiUrl('/products')}?categoryId=${typeId}&size=${size}&sort=price,desc`,
      )
      .pipe(map((response) => response.content));
  }

  reviews(id: number, page: number, size = 5): Observable<ProductReviews> {
    return this.http.get<ProductReviews>(
      `${apiUrl(`/products/${id}/reviews`)}?page=${page}&size=${size}&sort=createdAt,desc`,
    );
  }

  private filterParams(filter: ProductFilter): [string, string | number][] {
    const params: [string, string | number][] = [];

    if (filter.name) {
      params.push(['name', filter.name]);
    }

    if (filter.minPrice !== undefined) {
      params.push(['minPrice', filter.minPrice]);
    }

    if (filter.maxPrice !== undefined) {
      params.push(['maxPrice', filter.maxPrice]);
    }

    return params;
  }

  // parâmetros com valor viram `chave=valor`; os de apenas presença (como `summary`) ficam só com a chave
  private query(params: (string | (string | number)[])[]): string {
    return params
      .map((param) =>
        typeof param === 'string' ? param : `${param[0]}=${encodeURIComponent(param[1])}`,
      )
      .join('&');
  }
}
