import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { CheckoutRequest, Order, OrderStatusChange, OrderSummary } from './orders.models';
import { OrderService } from './order.service';

const summary: OrderSummary = {
  id: 4,
  clientId: 1,
  clientName: 'Ana',
  status: 'PAID',
  total: 1000,
  createdAt: '2026-01-01T00:00:00Z',
};

const order = { id: 4, status: 'AWAITING_PAYMENT' } as Order;

describe('OrderService', () => {
  let service: OrderService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(OrderService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists orders newest first with the default page size', async () => {
    const page = {
      content: [summary],
      page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
    };
    const result = firstValueFrom(service.list(0));

    httpMock.expectOne(`${apiUrl('/me/orders')}?page=0&size=10&sort=createdAt,desc`).flush(page);

    expect((await result).content).toEqual([summary]);
  });

  it('passes the requested page and size when listing', async () => {
    const result = firstValueFrom(service.list(2, 5));

    httpMock
      .expectOne(`${apiUrl('/me/orders')}?page=2&size=5&sort=createdAt,desc`)
      .flush({ content: [], page: { size: 5, number: 2, totalElements: 0, totalPages: 0 } });

    await result;
  });

  it('gets an order with GET /me/orders/{id}', async () => {
    const result = firstValueFrom(service.get(4));

    const request = httpMock.expectOne(apiUrl('/me/orders/4'));
    expect(request.request.method).toBe('GET');
    request.flush(order);

    expect((await result).id).toBe(4);
  });

  it('loads the status history with GET /me/orders/{id}/status-history', async () => {
    const history: OrderStatusChange[] = [
      {
        previousStatus: null,
        newStatus: 'AWAITING_PAYMENT',
        notes: null,
        updateTime: '2026-01-01T00:00:00Z',
      },
    ];
    const result = firstValueFrom(service.history(4));

    httpMock.expectOne(apiUrl('/me/orders/4/status-history')).flush(history);

    expect(await result).toEqual(history);
  });

  it('checks out with POST /me/orders sending the whole body', async () => {
    const body: CheckoutRequest = { addressId: 2, couponCode: 'BEMVINDO', expectedTotal: 900 };
    const result = firstValueFrom(service.checkout(body));

    const request = httpMock.expectOne(apiUrl('/me/orders'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush(order);

    await result;
  });

  it('cancels with POST /me/orders/{id}/cancel', async () => {
    const result = firstValueFrom(service.cancel(4));

    const request = httpMock.expectOne(apiUrl('/me/orders/4/cancel'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    request.flush({ ...order, status: 'CANCELLED' });

    await result;
  });

  it('requests a return with POST /me/orders/{id}/return sending the reason', async () => {
    const result = firstValueFrom(service.requestReturn(4, 'Veio com defeito'));

    const request = httpMock.expectOne(apiUrl('/me/orders/4/return'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ reason: 'Veio com defeito' });
    request.flush({ ...order, status: 'RETURN_REQUESTED' });

    await result;
  });
});
