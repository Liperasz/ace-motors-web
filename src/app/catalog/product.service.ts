import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, switchMap } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import {
  Product,
  ProductFilter,
  ProductImage,
  ProductReviews,
  ProductSummary,
} from './catalog.models';
import { CategoryService } from './category.service';

const MAX_PAGE_SIZE = 2000;

/** Imagem de capa: `coverImageUrl`, a primeira da galeria ou a `imageUrl` antiga. */
export function coverOf(product: Product | ProductSummary): string | null {
  const cover = 'coverImageUrl' in product ? product.coverImageUrl : undefined;
  const gallery = 'images' in product ? product.images : undefined;

  return cover ?? gallery?.[0]?.url ?? product.imageUrl ?? null;
}

/** Galeria do produto; sem `images`, usa a `imageUrl` como única imagem. */
export function galleryOf(product: Product): ProductImage[] {
  if (product.images) {
    return product.images;
  }

  if (product.imageUrl) {
    return [{ id: 0, url: product.imageUrl, altText: null, position: 0 }];
  }

  return [];
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly categoryService = inject(CategoryService);

  search(filter: ProductFilter, page: number, size = 12): Observable<Page<ProductSummary>> {
    return this.categoryService.hasGroups().pipe(
      switchMap((hasGroups) => {
        const needsClientFilter =
          !hasGroups && filter.typeId !== undefined && filter.technologyId !== undefined;

        if (needsClientFilter) {
          return this.searchOnClient(filter, page, size);
        }

        const categoryIds = [filter.typeId, filter.technologyId].filter((id) => id !== undefined);
        const query = this.query([
          ...this.filterParams(filter),
          ...categoryIds.map((id) => ['categoryId', id]),
          'summary',
          ['page', page],
          ['size', size],
        ]);

        return this.http.get<Page<ProductSummary>>(`${apiUrl('/products')}?${query}`);
      }),
    );
  }

  get(id: number): Observable<Product> {
    return this.http.get<Product>(apiUrl(`/products/${id}`));
  }

  /** Todos os produtos no formato completo, usado pelo corredor. */
  all(): Observable<Product[]> {
    return this.http
      .get<Page<Product>>(`${apiUrl('/products')}?size=${MAX_PAGE_SIZE}`)
      .pipe(map((response) => response.content));
  }

  reviews(id: number, page: number, size = 5): Observable<ProductReviews> {
    return this.http.get<ProductReviews>(
      `${apiUrl(`/products/${id}/reviews`)}?page=${page}&size=${size}&sort=createdAt,desc`,
    );
  }

  // sem filtro de várias categorias no backend: busca pelo tipo, filtra a tecnologia e pagina aqui
  private searchOnClient(
    filter: ProductFilter,
    page: number,
    size: number,
  ): Observable<Page<ProductSummary>> {
    const query = this.query([
      ...this.filterParams(filter),
      ['categoryId', filter.typeId!],
      ['size', MAX_PAGE_SIZE],
    ]);

    return this.http.get<Page<Product>>(`${apiUrl('/products')}?${query}`).pipe(
      map((response) => {
        const matches = response.content.filter((product) =>
          product.categories.some((category) => category.id === filter.technologyId),
        );
        const start = page * size;

        return {
          content: matches.slice(start, start + size).map((product) => this.toSummary(product)),
          page: {
            size,
            number: page,
            totalElements: matches.length,
            totalPages: Math.ceil(matches.length / size),
          },
        };
      }),
    );
  }

  private toSummary(product: Product): ProductSummary {
    return {
      id: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
      coverImageUrl: coverOf(product),
      status: product.status,
      averageRating: product.averageRating,
      reviewCount: product.reviewCount,
    };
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
