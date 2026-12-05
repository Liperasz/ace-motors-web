import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { SavedPaymentMethod, SavedPaymentMethodRequest } from './account.models';
import { PaymentMethodService } from './payment-method.service';

const saved: SavedPaymentMethod = {
  id: 7,
  type: 'CREDIT_CARD',
  nickname: 'Cartão principal',
  maskedData: '**** 4242',
  createdAt: '2026-01-01T00:00:00Z',
};

describe('PaymentMethodService', () => {
  let service: PaymentMethodService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PaymentMethodService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('requests one page sorted by id', async () => {
    const result = firstValueFrom(service.listPage(1, 10));
    const body = {
      content: [saved],
      page: { size: 10, number: 1, totalElements: 11, totalPages: 2 },
    };

    httpMock.expectOne(`${apiUrl('/me/payment-methods')}?page=1&size=10&sort=id,asc`).flush(body);

    expect(await result).toEqual(body);
  });

  it('fetches every page of saved payment methods', async () => {
    const other = { ...saved, id: 8 };
    const result = firstValueFrom(service.list());

    httpMock.expectOne(`${apiUrl('/me/payment-methods')}?page=0&size=2000&sort=id,asc`).flush({
      content: [saved],
      page: { size: 2000, number: 0, totalElements: 2, totalPages: 2 },
    });
    httpMock.expectOne(`${apiUrl('/me/payment-methods')}?page=1&size=2000&sort=id,asc`).flush({
      content: [other],
      page: { size: 2000, number: 1, totalElements: 2, totalPages: 2 },
    });

    expect(await result).toEqual([saved, other]);
  });

  it('creates a payment method with POST /me/payment-methods', async () => {
    const body: SavedPaymentMethodRequest = {
      type: 'CREDIT_CARD',
      nickname: 'Cartão principal',
      data: '4242424242424242',
    };
    const result = firstValueFrom(service.create(body));

    const request = httpMock.expectOne(apiUrl('/me/payment-methods'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush(saved);

    await result;
  });

  it('renames with PUT /me/payment-methods/{id} sending only the nickname', async () => {
    const result = firstValueFrom(service.rename(7, 'Trabalho'));

    const request = httpMock.expectOne(apiUrl('/me/payment-methods/7'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ nickname: 'Trabalho' });
    request.flush({ ...saved, nickname: 'Trabalho' });

    await result;
  });

  it('removes with DELETE /me/payment-methods/{id}', async () => {
    const result = firstValueFrom(service.remove(7));

    const request = httpMock.expectOne(apiUrl('/me/payment-methods/7'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    await result;
  });
});
