import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Page } from '../../core/api/api.models';
import { apiUrl } from '../../core/api/api-url';
import { Category } from '../../catalog/catalog.models';
import { CategoryRequest } from '../admin.models';

// a API pagina de 20 por padrão; categorias são poucas, então pedimos todas de uma vez
const MAX_PAGE_SIZE = 2000;

/** Categorias no painel: listagem, cadastro e modelo de ficha técnica. */
@Injectable({ providedIn: 'root' })
export class CategoryAdminService {
  private readonly http = inject(HttpClient);

  list(): Observable<Category[]> {
    return this.http
      .get<Page<Category>>(apiUrl('/categories'), {
        params: { sort: 'group,displayOrder', size: MAX_PAGE_SIZE },
      })
      .pipe(map((response) => response.content));
  }

  get(id: number): Observable<Category> {
    return this.http.get<Category>(apiUrl(`/categories/${id}`));
  }

  create(body: CategoryRequest): Observable<Category> {
    return this.http.post<Category>(apiUrl('/categories'), body);
  }

  update(id: number, body: CategoryRequest): Observable<Category> {
    return this.http.put<Category>(apiUrl(`/categories/${id}`), body);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl(`/categories/${id}`));
  }

  specTemplate(id: number): Observable<string[]> {
    return this.http.get<string[]>(apiUrl(`/categories/${id}/spec-template`));
  }
}
