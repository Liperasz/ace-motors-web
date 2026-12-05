import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { Address, Phone } from '../../account/account.models';
import { apiUrl } from '../../core/api/api-url';
import { Client, ClientStatusChange, ClientStatusRequest } from '../admin.models';
import { ClientAdminService } from './client-admin.service';

const client: Client = {
  id: 1,
  name: 'Ana',
  email: 'ana@example.com',
  status: 'ACTIVE',
  deactivatedAt: null,
  anonymizedAt: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const emptyPage = { content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } };

describe('ClientAdminService', () => {
  let service: ClientAdminService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ClientAdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('searches by name, email and status and omits the empty ones', async () => {
    const result = firstValueFrom(service.search({ name: 'Ana', email: '', status: 'BLOCKED' }, 2));

    httpMock
      .expectOne(`${apiUrl('/clients')}?name=Ana&status=BLOCKED&page=2&size=20`)
      .flush(emptyPage);

    expect((await result).content).toEqual([]);
  });

  it('gets a client with GET /clients/{id}', async () => {
    const result = firstValueFrom(service.get(1));

    const request = httpMock.expectOne(apiUrl('/clients/1'));
    expect(request.request.method).toBe('GET');
    request.flush(client);

    expect((await result).email).toBe('ana@example.com');
  });

  it('loads the addresses paged with GET /clients/{id}/addresses', async () => {
    const address = { id: 2, street: 'Rua A' } as Address;
    const result = firstValueFrom(service.addresses(1));

    httpMock.expectOne(`${apiUrl('/clients/1/addresses')}?page=0&size=20`).flush({
      content: [address],
      page: { size: 20, number: 0, totalElements: 1, totalPages: 1 },
    });

    expect((await result).content).toEqual([address]);
  });

  it('loads the phones paged with GET /clients/{id}/phones', async () => {
    const phone = { id: 3, number: '11999999999' } as Phone;
    const result = firstValueFrom(service.phones(1));

    httpMock.expectOne(`${apiUrl('/clients/1/phones')}?page=0&size=20`).flush({
      content: [phone],
      page: { size: 20, number: 0, totalElements: 1, totalPages: 1 },
    });

    expect((await result).content).toEqual([phone]);
  });

  it('changes the status with PUT /clients/{id}/status', async () => {
    const statusBody: ClientStatusRequest = { status: 'BLOCKED', notes: 'fraude' };
    const result = firstValueFrom(service.changeStatus(1, statusBody));

    const request = httpMock.expectOne(apiUrl('/clients/1/status'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(statusBody);
    request.flush({ ...client, status: 'BLOCKED' });

    expect((await result).status).toBe('BLOCKED');
  });

  it('loads the status history paged with GET /clients/{id}/status-history', async () => {
    const change: ClientStatusChange = {
      id: 1,
      previousStatus: null,
      newStatus: 'ACTIVE',
      changedById: null,
      changedByName: null,
      notes: null,
      updateTime: '2026-01-01T00:00:00Z',
    };
    const result = firstValueFrom(service.history(1));

    httpMock.expectOne(`${apiUrl('/clients/1/status-history')}?page=0&size=20`).flush({
      content: [change],
      page: { size: 20, number: 0, totalElements: 1, totalPages: 1 },
    });

    expect((await result).content).toEqual([change]);
  });
});
