import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../core/api/api-url';
import { Order, OrderSummary, Payment } from '../../orders/orders.models';
import { OrderStatusChangeAdmin, OrderStatusRequest } from '../admin.models';
import { OrderAdminService } from './order-admin.service';

const emptyPage = { content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } };

describe('OrderAdminService', () => {
  let service: OrderAdminService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(OrderAdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('searches newest first with every filter that is set', async () => {
    const result = firstValueFrom(
      service.search({ status: 'PAID', clientId: 2, from: '2026-12-01', to: '2026-12-04' }, 0),
    );

    httpMock
      .expectOne(
        `${apiUrl('/orders')}?status=PAID&clientId=2&from=2026-12-01&to=2026-12-04&sort=createdAt,desc&page=0&size=20`,
      )
      .flush(emptyPage);

    expect((await result).content).toEqual([]);
  });

  it('searches without filters when none is set', async () => {
    const result = firstValueFrom(service.search({}, 3));

    httpMock
      .expectOne(`${apiUrl('/orders')}?sort=createdAt,desc&page=3&size=20`)
      .flush({ content: [{ id: 1 } as OrderSummary], page: emptyPage.page });

    expect((await result).content.length).toBe(1);
  });

  it('gets an order with GET /orders/{id}', async () => {
    const result = firstValueFrom(service.get(4));

    const request = httpMock.expectOne(apiUrl('/orders/4'));
    expect(request.request.method).toBe('GET');
    request.flush({ id: 4, status: 'PAID' } as Order);

    expect((await result).status).toBe('PAID');
  });

  it('changes the status with PUT /orders/{id}/status sending the notes', async () => {
    const body: OrderStatusRequest = { status: 'SHIPPED', notes: 'postado' };
    const result = firstValueFrom(service.changeStatus(4, body));

    const request = httpMock.expectOne(apiUrl('/orders/4/status'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(body);
    request.flush({ id: 4, status: 'SHIPPED' } as Order);

    await result;
  });

  it('loads the status history paged with GET /orders/{id}/status-history', async () => {
    const change: OrderStatusChangeAdmin = {
      id: 1,
      previousStatus: null,
      newStatus: 'AWAITING_PAYMENT',
      changedById: null,
      changedByName: null,
      notes: null,
      updateTime: '2026-01-01T00:00:00Z',
    };
    const result = firstValueFrom(service.history(4));

    httpMock.expectOne(`${apiUrl('/orders/4/status-history')}?page=0&size=20`).flush({
      content: [change],
      page: { size: 20, number: 0, totalElements: 1, totalPages: 1 },
    });

    expect((await result).content).toEqual([change]);
  });

  it('lists the payments of an order paged with GET /orders/{id}/payments', async () => {
    const payment = { id: 9, orderId: 4, status: 'PENDING' } as Payment;
    const result = firstValueFrom(service.payments(4, 2));

    httpMock.expectOne(`${apiUrl('/orders/4/payments')}?page=2&size=20`).flush({
      content: [payment],
      page: { size: 20, number: 2, totalElements: 41, totalPages: 3 },
    });

    expect((await result).content).toEqual([payment]);
  });

  it('confirms a PIX payment with POST /payments/{id}/confirm', async () => {
    const result = firstValueFrom(service.confirmPayment(9));

    const request = httpMock.expectOne(apiUrl('/payments/9/confirm'));
    expect(request.request.method).toBe('POST');
    request.flush({ id: 9, status: 'APPROVED' } as Payment);

    expect((await result).status).toBe('APPROVED');
  });
});
