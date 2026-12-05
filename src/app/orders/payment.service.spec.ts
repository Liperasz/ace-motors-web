import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { Payment, PaymentRequest } from './orders.models';
import { PaymentService } from './payment.service';

const payment: Payment = {
  id: 12,
  orderId: 4,
  method: 'PIX',
  status: 'PENDING',
  amount: 1000,
  transactionCode: '00020126...',
  savedPaymentMethodId: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('PaymentService', () => {
  let service: PaymentService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PaymentService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('pays an order with POST /me/orders/{orderId}/payments', async () => {
    const body: PaymentRequest = { method: 'PIX' };
    const result = firstValueFrom(service.pay(4, body));

    const request = httpMock.expectOne(apiUrl('/me/orders/4/payments'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush(payment);

    expect((await result).id).toBe(12);
  });

  it('fetches every page of the payments of an order', async () => {
    const older = { ...payment, id: 11 };
    const result = firstValueFrom(service.list(4));

    httpMock.expectOne(`${apiUrl('/me/orders/4/payments')}?page=0&size=2000`).flush({
      content: [payment],
      page: { size: 2000, number: 0, totalElements: 2, totalPages: 2 },
    });
    httpMock.expectOne(`${apiUrl('/me/orders/4/payments')}?page=1&size=2000`).flush({
      content: [older],
      page: { size: 2000, number: 1, totalElements: 2, totalPages: 2 },
    });

    expect(await result).toEqual([payment, older]);
  });

  it('cancels a pix payment with POST /me/payments/{id}/cancel', async () => {
    const result = firstValueFrom(service.cancelPix(12));

    const request = httpMock.expectOne(apiUrl('/me/payments/12/cancel'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    request.flush({ ...payment, status: 'DECLINED' });

    await result;
  });
});
