import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Page } from '../../core/api/api.models';
import { apiUrl } from '../../core/api/api-url';
import { Product, ProductImage, ProductStatus } from '../../catalog/catalog.models';
import { ProductRequest, ProductStatusChange, ProductStatusRequest } from '../admin.models';
import { adminParams } from '../shared/admin-params';

/** Filtros da listagem de produtos no painel. */
export interface AdminProductFilter {
  name?: string;
  /** Vários ids viram `categoryId` repetido; a API exige todas as categorias. */
  categoryId?: number | number[];
  status?: ProductStatus;
}

/** Produtos no painel: listagem, cadastro, status, histórico e galeria. */
@Injectable({ providedIn: 'root' })
export class AdminProductService {
  private readonly http = inject(HttpClient);

  search(filter: AdminProductFilter, page: number, size = 20): Observable<Page<Product>> {
    let params = adminParams({ name: filter.name });

    // a API aceita `categoryId` repetido, então cada id entra como um parâmetro
    for (const id of [filter.categoryId ?? []].flat()) {
      params = params.append('categoryId', id);
    }

    const rest = adminParams({ status: filter.status, sort: 'name', page, size });

    for (const key of rest.keys()) {
      params = params.set(key, rest.get(key)!);
    }

    return this.http.get<Page<Product>>(apiUrl('/products'), { params });
  }

  get(id: number): Observable<Product> {
    return this.http.get<Product>(apiUrl(`/products/${id}`));
  }

  create(body: ProductRequest): Observable<Product> {
    return this.http.post<Product>(apiUrl('/products'), body);
  }

  update(id: number, body: ProductRequest): Observable<Product> {
    return this.http.put<Product>(apiUrl(`/products/${id}`), body);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl(`/products/${id}`));
  }

  changeStatus(id: number, body: ProductStatusRequest): Observable<Product> {
    return this.http.put<Product>(apiUrl(`/products/${id}/status`), body);
  }

  history(id: number, page = 0, size = 20): Observable<Page<ProductStatusChange>> {
    const params = adminParams({ page, size });

    return this.http.get<Page<ProductStatusChange>>(apiUrl(`/products/${id}/status-history`), {
      params,
    });
  }

  addImage(id: number, file: File, altText?: string): Observable<ProductImage> {
    const body = new FormData();

    body.append('file', file);

    // o campo só vai se houver texto, para a API tratar a ausência como opcional
    if (altText) {
      body.append('altText', altText);
    }

    return this.http.post<ProductImage>(apiUrl(`/products/${id}/images`), body);
  }

  removeImage(id: number, imageId: number): Observable<void> {
    return this.http.delete<void>(apiUrl(`/products/${id}/images/${imageId}`));
  }

  reorderImages(id: number, imageIds: number[]): Observable<void> {
    return this.http.put<void>(apiUrl(`/products/${id}/images/order`), { imageIds });
  }
}
