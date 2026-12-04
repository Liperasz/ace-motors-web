import { environment } from '../../../environments/environment';

/** Builds an absolute backend url from a path such as `/api/products`. */
export function apiUrl(path: string): string {
  return `${environment.apiUrl}${path}`;
}

/** Resolves an uploaded image path, or `null` when the item has no image. */
export function imageUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }

  return apiUrl(path);
}
