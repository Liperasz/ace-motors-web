import { EMPTY, expand, Observable, reduce } from 'rxjs';
import { Page } from './api.models';

/** Maior página que a API aceita (`size`). */
export const MAX_PAGE_SIZE = 2000;

/**
 * Busca todas as páginas de uma lista paginada, uma depois da outra, e junta o conteúdo.
 * Serve para dados que o front precisa inteiros (filtros, mapas de ids); listas que o
 * usuário lê devem ser paginadas na tela.
 */
export function fetchAllPages<T>(
  fetchPage: (page: number) => Observable<Page<T>>,
): Observable<T[]> {
  return fetchPage(0).pipe(
    expand((response) =>
      response.page.number + 1 < response.page.totalPages
        ? fetchPage(response.page.number + 1)
        : EMPTY,
    ),
    reduce((items, response) => [...items, ...response.content], [] as T[]),
  );
}
