import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, shareReplay } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { fetchAllPages, MAX_PAGE_SIZE } from '../core/api/fetch-all-pages';
import { Category, CategoryGroup } from './catalog.models';

export interface CategoryGroups {
  types: Category[];
  technologies: Category[];
}

/** Categorias do catálogo, separadas em tipos de veículo e tecnologias. */
@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);

  // carregando todas as categorias uma vez só; a API ordena por displayOrder (e desempata por id)
  private readonly categories$ = fetchAllPages((page) =>
    this.http.get<Page<Category>>(apiUrl('/categories'), {
      params: { page, size: MAX_PAGE_SIZE, sort: 'displayOrder,asc' },
    }),
  ).pipe(shareReplay(1));

  groups(): Observable<CategoryGroups> {
    return forkJoin({ types: this.types(), technologies: this.technologies() });
  }

  types(): Observable<Category[]> {
    return this.ofGroup('VEHICLE_TYPE');
  }

  technologies(): Observable<Category[]> {
    return this.ofGroup('TECHNOLOGY');
  }

  private ofGroup(group: CategoryGroup): Observable<Category[]> {
    return this.categories$.pipe(
      // a lista já está inteira na memória: só joga as sem ordem (nulas) para o fim, pois o MySQL as põe primeiro
      map((categories) =>
        categories
          .filter((category) => category.group === group)
          .sort((a, b) => (a.displayOrder ?? Infinity) - (b.displayOrder ?? Infinity)),
      ),
    );
  }
}
