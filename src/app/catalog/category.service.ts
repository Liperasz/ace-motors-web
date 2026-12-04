import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, shareReplay } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { Category, CategoryGroup } from './catalog.models';

export interface CategoryGroups {
  types: Category[];
  technologies: Category[];
}

/** Categorias do catálogo, separadas em tipos de veículo e tecnologias. */
@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);

  // carregando as categorias uma vez só
  private readonly categories$ = this.http
    .get<Category[] | Page<Category>>(apiUrl('/categories'), { params: { size: 2000 } })
    .pipe(
      map((response) => (Array.isArray(response) ? response : response.content)),
      shareReplay(1),
    );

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
      map((categories) =>
        categories
          .filter((category) => category.group === group)
          .sort((a, b) => (a.displayOrder ?? Infinity) - (b.displayOrder ?? Infinity)),
      ),
    );
  }
}
