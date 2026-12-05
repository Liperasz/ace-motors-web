import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../core/api/api-url';
import { Coupon, CouponRequest } from '../admin.models';
import { CouponAdminService } from './coupon-admin.service';

const coupon: Coupon = {
  id: 2,
  code: 'BEMVINDO',
  type: 'PERCENTAGE',
  value: 10,
  startDate: '2026-12-01',
  expirationDate: '2026-12-31',
  maxUsage: 100,
  currentUsage: 3,
  active: true,
};

const body: CouponRequest = {
  code: 'BEMVINDO',
  type: 'PERCENTAGE',
  value: 10,
  startDate: '2026-12-01',
  expirationDate: '2026-12-31',
  maxUsage: 100,
};

const emptyPage = { content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } };

describe('CouponAdminService', () => {
  let service: CouponAdminService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CouponAdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('searches by code, active flag and validity date, keeping active=false', async () => {
    const result = firstValueFrom(
      service.search({ code: 'BEM', active: false, validOn: '2026-12-04' }, 0),
    );

    httpMock
      .expectOne(`${apiUrl('/coupons')}?code=BEM&active=false&validOn=2026-12-04&page=0&size=20`)
      .flush(emptyPage);

    expect((await result).content).toEqual([]);
  });

  it('gets a coupon with GET /coupons/{id}', async () => {
    const result = firstValueFrom(service.get(2));

    const request = httpMock.expectOne(apiUrl('/coupons/2'));
    expect(request.request.method).toBe('GET');
    request.flush(coupon);

    expect((await result).code).toBe('BEMVINDO');
  });

  it('creates with POST /coupons sending the whole body', async () => {
    const result = firstValueFrom(service.create(body));

    const request = httpMock.expectOne(apiUrl('/coupons'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush(coupon);

    await result;
  });

  it('updates with PUT /coupons/{id} sending the whole body', async () => {
    const result = firstValueFrom(service.update(2, body));

    const request = httpMock.expectOne(apiUrl('/coupons/2'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(body);
    request.flush(coupon);

    await result;
  });

  it('removes with DELETE /coupons/{id}', async () => {
    const result = firstValueFrom(service.remove(2));

    const request = httpMock.expectOne(apiUrl('/coupons/2'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    await result;
  });

  it('sets the active flag with PUT /coupons/{id}/active sending the bare boolean as JSON', async () => {
    const result = firstValueFrom(service.setActive(2, false));

    const request = httpMock.expectOne(apiUrl('/coupons/2/active'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toBe(false);
    expect(request.request.headers.get('Content-Type')).toBe('application/json');
    request.flush(null, { status: 204, statusText: 'No Content' });

    await result;
  });
});
