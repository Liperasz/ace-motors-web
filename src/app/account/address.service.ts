import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { Address, AddressRequest } from './account.models';

/** Endereços salvos do cliente logado. */
@Injectable({ providedIn: 'root' })
export class AddressService {
  private readonly http = inject(HttpClient);

  list(page = 0, size = 10): Observable<Page<Address>> {
    return this.http.get<Page<Address>>(
      `${apiUrl('/me/addresses')}?page=${page}&size=${size}&sort=id,asc`,
    );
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
