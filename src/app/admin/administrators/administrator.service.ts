import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Page } from '../../core/api/api.models';
import { apiUrl } from '../../core/api/api-url';
import {
  Administrator,
  AdministratorCreateRequest,
  AdministratorUpdateRequest,
} from '../admin.models';
import { adminParams } from '../shared/admin-params';

/** Administradores do painel; cada ação exige o papel de super administrador. */
@Injectable({ providedIn: 'root' })
export class AdministratorService {
  private readonly http = inject(HttpClient);

  search(page: number, size = 20): Observable<Page<Administrator>> {
    const params = adminParams({ page, size });

    return this.http.get<Page<Administrator>>(apiUrl('/administrators'), { params });
  }

  get(id: number): Observable<Administrator> {
    return this.http.get<Administrator>(apiUrl(`/administrators/${id}`));
  }

  create(body: AdministratorCreateRequest): Observable<Administrator> {
    return this.http.post<Administrator>(apiUrl('/administrators'), body);
  }

  update(id: number, body: AdministratorUpdateRequest): Observable<Administrator> {
    return this.http.put<Administrator>(apiUrl(`/administrators/${id}`), body);
  }

  // a API desativa em vez de apagar, então o registro continua na listagem
  deactivate(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl(`/administrators/${id}`));
  }

  reactivate(id: number): Observable<Administrator> {
    return this.http.post<Administrator>(apiUrl(`/administrators/${id}/reactivate`), null);
  }
}
