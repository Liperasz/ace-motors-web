import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, shareReplay } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { Category } from './catalog.models';

// ids das tecnologias no seed (provisório até a mudança 06 do backend)
export const TECHNOLOGY_FALLBACK_IDS = [2, 3, 4];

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
    return this.categories$.pipe(map((categories) => this.split(categories)));
  }

  /** Indica se o backend já envia o campo `group` nas categorias. */
  hasGroups(): Observable<boolean> {
    return this.categories$.pipe(
      map((categories) => categories.some((category) => category.group)),
    );
  }

  private split(categories: Category[]): CategoryGroups {
    const hasGroup = categories.some((category) => category.group);

    const isTechnology = (category: Category): boolean =>
      hasGroup ? category.group === 'TECHNOLOGY' : TECHNOLOGY_FALLBACK_IDS.includes(category.id);

    return {
      types: categories.filter((category) => !isTechnology(category)),
      technologies: categories.filter(isTechnology),
    };
  }
}
