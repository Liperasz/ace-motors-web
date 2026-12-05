import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../core/api/api-url';
import {
  Administrator,
  AdministratorCreateRequest,
  AdministratorUpdateRequest,
} from '../admin.models';
import { AdministratorService } from './administrator.service';

const administrator: Administrator = {
  id: 3,
  name: 'Bruno',
  email: 'bruno@example.com',
  status: 'ACTIVE',
  superAdmin: false,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('AdministratorService', () => {
  let service: AdministratorService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AdministratorService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists administrators with the page and size', async () => {
    const result = firstValueFrom(service.search(1));

    httpMock.expectOne(`${apiUrl('/administrators')}?page=1&size=20`).flush({
      content: [administrator],
      page: { size: 20, number: 1, totalElements: 1, totalPages: 1 },
    });

    expect((await result).content).toEqual([administrator]);
  });

  it('gets an administrator with GET /administrators/{id}', async () => {
    const result = firstValueFrom(service.get(3));

    const request = httpMock.expectOne(apiUrl('/administrators/3'));
    expect(request.request.method).toBe('GET');
    request.flush(administrator);

    expect((await result).name).toBe('Bruno');
  });

  it('creates with POST /administrators sending the whole body', async () => {
    const body: AdministratorCreateRequest = {
      name: 'Bruno',
      email: 'bruno@example.com',
      password: 'senha-forte-1',
      superAdmin: true,
    };
    const result = firstValueFrom(service.create(body));

    const request = httpMock.expectOne(apiUrl('/administrators'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush(administrator);

    await result;
  });

  it('updates with PUT /administrators/{id} without a password', async () => {
    const body: AdministratorUpdateRequest = { name: 'Bruno', email: 'bruno@example.com' };
    const result = firstValueFrom(service.update(3, body));

    const request = httpMock.expectOne(apiUrl('/administrators/3'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(body);
    request.flush(administrator);

    await result;
  });

  it('deactivates with DELETE /administrators/{id}', async () => {
    const result = firstValueFrom(service.deactivate(3));

    const request = httpMock.expectOne(apiUrl('/administrators/3'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });

    await result;
  });

  it('reactivates with POST /administrators/{id}/reactivate', async () => {
    const result = firstValueFrom(service.reactivate(3));

    const request = httpMock.expectOne(apiUrl('/administrators/3/reactivate'));
    expect(request.request.method).toBe('POST');
    request.flush(administrator);

    expect((await result).id).toBe(3);
  });
});
