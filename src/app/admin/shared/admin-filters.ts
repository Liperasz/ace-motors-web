import { ActivatedRoute, Router } from '@angular/router';

export type ListQuery = { page: number } & Record<string, string | number>;

/** Lê a página e os filtros da URL; a página começa em 0 e filtros vazios são ignorados. */
export function readListQuery(route: ActivatedRoute): ListQuery {
  const params = route.snapshot.queryParamMap;
  const query: ListQuery = { page: Number(params.get('page')) || 0 };

  for (const key of params.keys) {
    const value = params.get(key);

    if (key !== 'page' && value) {
      query[key] = value;
    }
  }

  return query;
}

/** Grava a página e os filtros na URL, sem empilhar histórico e sem valores vazios. */
export function writeListQuery(router: Router, query: ListQuery): Promise<boolean> {
  const queryParams: Record<string, string | number> = {};

  for (const [key, value] of Object.entries(query)) {
    // a primeira página é o padrão, então não precisa aparecer na URL
    if (value === '' || (key === 'page' && value === 0)) {
      continue;
    }

    queryParams[key] = value;
  }

  return router.navigate([], { queryParams, replaceUrl: true });
}
