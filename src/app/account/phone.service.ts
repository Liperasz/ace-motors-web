import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Page } from '../core/api/api.models';
import { apiUrl } from '../core/api/api-url';
import { Phone, PhoneRequest } from './account.models';

/** Telefones salvos do cliente logado. */
@Injectable({ providedIn: 'root' })
export class PhoneService {
  private readonly http = inject(HttpClient);

  list(page: number, size = 10): Observable<Page<Phone>> {
    return this.http.get<Page<Phone>>(
      `${apiUrl('/me/phones')}?page=${page}&size=${size}&sort=id,asc`,
    );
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
