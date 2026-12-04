import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { Phone, PhoneRequest } from './account.models';

const MAX_PAGE_SIZE = 2000;

/** Telefones salvos do cliente logado. */
@Injectable({ providedIn: 'root' })
export class PhoneService {
  private readonly http = inject(HttpClient);

  list(): Observable<Phone[]> {
    return this.http
      .get<Page<Phone>>(`${apiUrl('/me/phones')}?size=${MAX_PAGE_SIZE}`)
      .pipe(map((response) => response.content));
  }

  create(body: PhoneRequest): Observable<Phone> {
    return this.http.post<Phone>(apiUrl('/me/phones'), body);
  }

  update(id: number, body: PhoneRequest): Observable<Phone> {
    return this.http.put<Phone>(apiUrl(`/me/phones/${id}`), body);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl(`/me/phones/${id}`));
  }
}
