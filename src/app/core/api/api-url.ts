import { environment } from '../../../environments/environment';

/** Monta a url absoluta do backend a partir de um caminho como `/api/products`. */
export function apiUrl(path: string): string {
  return `${environment.apiUrl}${path}`;
}

/** Resolve o caminho de uma imagem enviada, ou `null` quando o item não tem imagem. */
export function imageUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }

  return apiUrl(path);
}
