import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { Address, AddressRequest } from './account.models';
import { AddressService } from './address.service';

const body: AddressRequest = {
  street: 'Rua das Flores',
  number: '120',
  complement: null,
  neighborhood: 'Centro',
  city: 'Curitiba',
  state: 'PR',
  zipCode: '80000-000',
};

const address: Address = { id: 3, ...body, createdAt: '2026-01-01T00:00:00Z' };

describe('AddressService', () => {
  let service: AddressService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AddressService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('requests one page sorted by id', async () => {
    const result = firstValueFrom(service.list(2, 10));
    const page = {
      content: [address],
      page: { size: 10, number: 2, totalElements: 21, totalPages: 3 },
    };

    httpMock.expectOne(`${apiUrl('/me/addresses')}?page=2&size=10&sort=id,asc`).flush(page);

    expect(await result).toEqual(page);
  });

  it('creates an address with POST /me/addresses', async () => {
    const result = firstValueFrom(service.create(body));

    const request = httpMock.expectOne(apiUrl('/me/addresses'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush(address);

    expect((await result).id).toBe(3);
  });

  it('updates an address with PUT /me/addresses/{id}', async () => {
    const result = firstValueFrom(service.update(3, body));

    const request = httpMock.expectOne(apiUrl('/me/addresses/3'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(body);
    request.flush(address);

    await result;
  });

  it('removes an address with DELETE /me/addresses/{id}', async () => {
    const result = firstValueFrom(service.remove(3));

    const request = httpMock.expectOne(apiUrl('/me/addresses/3'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    await result;
  });
});
