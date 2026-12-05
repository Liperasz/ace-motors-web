import { HttpParams } from '@angular/common/http';

type ParamValue = string | number | boolean | null | undefined;

/** Monta os parâmetros da URL, deixando de fora os vazios; `false` e `0` são valores válidos. */
export function adminParams(values: Record<string, ParamValue>): HttpParams {
  let params = new HttpParams();

  for (const [key, value] of Object.entries(values)) {
    // filtro sem valor não deve virar `?name=` na URL
    if (value === undefined || value === null || value === '') {
      continue;
    }

    params = params.set(key, String(value));
  }

  return params;
}
