import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { Address, AddressRequest } from './account.models';

const MAX_PAGE_SIZE = 2000;

/** Endereços salvos do cliente logado. */
@Injectable({ providedIn: 'root' })
export class AddressService {
  private readonly http = inject(HttpClient);

  list(): Observable<Address[]> {
    return this.http
      .get<Page<Address>>(`${apiUrl('/me/addresses')}?size=${MAX_PAGE_SIZE}`)
      .pipe(map((response) => response.content));
  }

  create(body: AddressRequest): Observable<Address> {
    return this.http.post<Address>(apiUrl('/me/addresses'), body);
  }

  update(id: number, body: AddressRequest): Observable<Address> {
    return this.http.put<Address>(apiUrl(`/me/addresses/${id}`), body);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl(`/me/addresses/${id}`));
  }
}
