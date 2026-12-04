import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ProductSummary } from '../catalog/catalog.models';
import { apiUrl } from '../core/api/api-url';
import { Favorite } from './account.models';
import { FavoriteService } from './favorite.service';

const summary: ProductSummary = {
  id: 9,
  name: 'Ace GT',
  price: 250000,
  coverImageUrl: null,
  status: 'ACTIVE',
  averageRating: null,
  reviewCount: 0,
};

const favorite: Favorite = { id: 2, product: summary, createdAt: '2026-01-01T00:00:00Z' };

describe('FavoriteService', () => {
  let service: FavoriteService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(FavoriteService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists every favorite unwrapped from the page', async () => {
    const result = firstValueFrom(service.list());

    httpMock.expectOne(`${apiUrl('/me/favorites')}?size=2000`).flush({
      content: [favorite],
      page: { size: 2000, number: 0, totalElements: 1, totalPages: 1 },
    });

    expect(await result).toEqual([favorite]);
  });

  it('adds a favorite by product id with POST /me/favorites', async () => {
    const result = firstValueFrom(service.add(9));

    const request = httpMock.expectOne(apiUrl('/me/favorites'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ productId: 9 });
    request.flush(favorite);

    expect((await result).id).toBe(2);
  });

  it('removes a favorite with DELETE /me/favorites/{id}', async () => {
    const result = firstValueFrom(service.remove(2));

    const request = httpMock.expectOne(apiUrl('/me/favorites/2'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    await result;
  });
});
