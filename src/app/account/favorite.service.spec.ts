import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ProductSummary } from '../catalog/catalog.models';
import { apiUrl } from '../core/api/api-url';
import { AuthService } from '../core/auth/auth.service';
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
  const profile = signal<{ id: number } | null>({ id: 1 });
  let service: FavoriteService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { profile } },
      ],
    });
    profile.set({ id: 1 });
    service = TestBed.inject(FavoriteService);
    httpMock = TestBed.inject(HttpTestingController);
    TestBed.tick();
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

  it('caches the product ids on first load only', () => {
    service.ensureLoaded();
    service.ensureLoaded();

    httpMock.expectOne(`${apiUrl('/me/favorites')}?size=2000`).flush({
      content: [favorite],
      page: { size: 2000, number: 0, totalElements: 1, totalPages: 1 },
    });

    expect(service.ids().get(9)).toBe(2);
  });

  it('keeps the ids in step with add and remove', () => {
    service.add(9).subscribe();
    httpMock.expectOne(apiUrl('/me/favorites')).flush(favorite);

    expect(service.ids().get(9)).toBe(2);

    service.remove(2).subscribe();
    httpMock.expectOne(apiUrl('/me/favorites/2')).flush(null);

    expect(service.ids().has(9)).toBe(false);
  });

  it('forgets the cache when the session changes', () => {
    service.add(9).subscribe();
    httpMock.expectOne(apiUrl('/me/favorites')).flush(favorite);

    profile.set(null);
    TestBed.tick();

    expect(service.ids().size).toBe(0);
  });
});
