import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { Review, ReviewableItem } from './orders.models';
import { ReviewService } from './review.service';

const review: Review = {
  id: 6,
  orderItemId: 11,
  productId: 9,
  productName: 'Ace GT',
  clientId: 1,
  clientName: 'Ana',
  rating: 5,
  comment: 'Ótimo',
  createdAt: '2026-01-01T00:00:00Z',
};

const reviewable: ReviewableItem = {
  orderItemId: 11,
  orderId: 4,
  orderCreatedAt: '2026-01-01T00:00:00',
  productId: 9,
  productName: 'Ace GT',
  quantity: 1,
};

describe('ReviewService', () => {
  let service: ReviewService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReviewService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('reads a public review with GET /reviews/{id}', async () => {
    const result = firstValueFrom(service.get(6));

    const request = httpMock.expectOne(apiUrl('/reviews/6'));
    expect(request.request.method).toBe('GET');
    request.flush(review);

    expect((await result).id).toBe(6);
  });

  it('creates a review with POST /me/order-items/{orderItemId}/review', async () => {
    const result = firstValueFrom(service.create(11, { rating: 5, comment: 'Ótimo' }));

    const request = httpMock.expectOne(apiUrl('/me/order-items/11/review'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ rating: 5, comment: 'Ótimo' });
    request.flush(review);

    expect((await result).id).toBe(6);
  });

  it('updates a review with PUT /me/reviews/{id}', async () => {
    const result = firstValueFrom(service.update(6, { rating: 4 }));

    const request = httpMock.expectOne(apiUrl('/me/reviews/6'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ rating: 4 });
    request.flush({ ...review, rating: 4 });

    await result;
  });

  it('removes a review with DELETE /me/reviews/{id}', async () => {
    const result = firstValueFrom(service.remove(6));

    const request = httpMock.expectOne(apiUrl('/me/reviews/6'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    await result;
  });

  it('lists reviewable items with no query string when no product is given', async () => {
    const result = firstValueFrom(service.reviewable());

    const request = httpMock.expectOne(apiUrl('/me/order-items/reviewable'));
    expect(request.request.method).toBe('GET');
    request.flush([reviewable]);

    expect(await result).toEqual([reviewable]);
  });

  it('filters reviewable items by product with ?productId=', async () => {
    const result = firstValueFrom(service.reviewable(9));

    httpMock.expectOne(`${apiUrl('/me/order-items/reviewable')}?productId=9`).flush([]);

    expect(await result).toEqual([]);
  });
});
