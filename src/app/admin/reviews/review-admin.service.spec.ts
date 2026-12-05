import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../core/api/api-url';
import { ProductReviews } from '../../catalog/catalog.models';
import { ReviewAdminService } from './review-admin.service';

describe('ReviewAdminService', () => {
  let service: ReviewAdminService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReviewAdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists the reviews of a product newest first', async () => {
    const reviews: ProductReviews = {
      productId: 7,
      averageRating: 4,
      reviews: { content: [], page: { size: 20, number: 1, totalElements: 0, totalPages: 0 } },
    };
    const result = firstValueFrom(service.forProduct(7, 1));

    httpMock
      .expectOne(`${apiUrl('/products/7/reviews')}?sort=createdAt,desc&page=1&size=20`)
      .flush(reviews);

    expect((await result).productId).toBe(7);
  });

  it('moderates with DELETE /reviews/{id} sending the reason as the body', async () => {
    const result = firstValueFrom(service.remove(5, 'linguagem ofensiva'));

    const request = httpMock.expectOne(apiUrl('/reviews/5'));
    expect(request.request.method).toBe('DELETE');
    expect(request.request.body).toEqual({ reason: 'linguagem ofensiva' });
    request.flush(null);

    await result;
  });
});
