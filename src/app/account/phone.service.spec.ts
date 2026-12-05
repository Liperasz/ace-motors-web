import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { Phone } from './account.models';
import { PhoneService } from './phone.service';

const phone: Phone = { id: 5, number: '41999998888', createdAt: '2026-01-01T00:00:00Z' };

describe('PhoneService', () => {
  let service: PhoneService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PhoneService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists one page sorted by id', async () => {
    const result = firstValueFrom(service.list(1, 10));
    const body = {
      content: [phone],
      page: { size: 10, number: 1, totalElements: 11, totalPages: 2 },
    };

    httpMock.expectOne(`${apiUrl('/me/phones')}?page=1&size=10&sort=id,asc`).flush(body);

    expect(await result).toEqual(body);
  });

  it('creates a phone with POST /me/phones', async () => {
    const result = firstValueFrom(service.create({ number: '41999998888' }));

    const request = httpMock.expectOne(apiUrl('/me/phones'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ number: '41999998888' });
    request.flush(phone);

    await result;
  });

  it('updates a phone with PUT /me/phones/{id}', async () => {
    const result = firstValueFrom(service.update(5, { number: '41911112222' }));

    const request = httpMock.expectOne(apiUrl('/me/phones/5'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ number: '41911112222' });
    request.flush(phone);

    await result;
  });

  it('removes a phone with DELETE /me/phones/{id}', async () => {
    const result = firstValueFrom(service.remove(5));

    const request = httpMock.expectOne(apiUrl('/me/phones/5'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    await result;
  });
});
