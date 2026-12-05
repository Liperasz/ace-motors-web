import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Address, Phone } from '../../account/account.models';
import { Page } from '../../core/api/api.models';
import { apiUrl } from '../../core/api/api-url';
import { Client, ClientStatus, ClientStatusChange, ClientStatusRequest } from '../admin.models';
import { adminParams } from '../shared/admin-params';

/** Filtros da listagem de clientes no painel. */
export interface AdminClientFilter {
  name?: string;
  email?: string;
  status?: ClientStatus;
}

/** Clientes no painel: busca, detalhe, endereços, telefones e status. */
@Injectable({ providedIn: 'root' })
export class ClientAdminService {
  private readonly http = inject(HttpClient);

  search(filter: AdminClientFilter, page: number, size = 20): Observable<Page<Client>> {
    const params = adminParams({ ...filter, page, size });

    return this.http.get<Page<Client>>(apiUrl('/clients'), { params });
  }

  get(id: number): Observable<Client> {
    return this.http.get<Client>(apiUrl(`/clients/${id}`));
  }

  addresses(id: number, page = 0, size = 20): Observable<Page<Address>> {
    const params = adminParams({ page, size });

    return this.http.get<Page<Address>>(apiUrl(`/clients/${id}/addresses`), { params });
  }

  phones(id: number, page = 0, size = 20): Observable<Page<Phone>> {
    const params = adminParams({ page, size });

    return this.http.get<Page<Phone>>(apiUrl(`/clients/${id}/phones`), { params });
  }

  changeStatus(id: number, body: ClientStatusRequest): Observable<Client> {
    return this.http.put<Client>(apiUrl(`/clients/${id}/status`), body);
  }

  history(id: number, page = 0, size = 20): Observable<Page<ClientStatusChange>> {
    const params = adminParams({ page, size });

    return this.http.get<Page<ClientStatusChange>>(apiUrl(`/clients/${id}/status-history`), {
      params,
    });
  }
}
