import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { CouponValidation } from '../orders/orders.models';
import { CouponService } from './coupon.service';

const validation: CouponValidation = {
  code: 'BEM VINDO',
  type: 'PERCENTAGE',
  value: 10,
  subtotal: 100.5,
  discount: 10.05,
  total: 90.45,
};

describe('CouponService', () => {
  let service: CouponService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CouponService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('validates a coupon with an encoded code and a two-decimal subtotal', async () => {
    const result = firstValueFrom(service.validate('BEM VINDO', 100.5));

    httpMock
      .expectOne(`${apiUrl('/me/coupons/validate')}?code=BEM%20VINDO&subtotal=100.50`)
      .flush(validation);

    expect((await result).total).toBe(90.45);
  });

  it('encodes reserved characters in the code', async () => {
    const result = firstValueFrom(service.validate('A&B=C', 20));

    httpMock
      .expectOne(`${apiUrl('/me/coupons/validate')}?code=A%26B%3DC&subtotal=20.00`)
      .flush({ ...validation, code: 'A&B=C' });

    await result;
  });
});
