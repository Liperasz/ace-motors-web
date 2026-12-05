import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { Category, Product, ProductSummary } from './catalog.models';
import { galleryOf, coverOf, ProductService } from './product.service';

function product(id: number, categories: Category[], extra: Partial<Product> = {}): Product {
  return {
    id,
    name: `Product ${id}`,
    description: null,
    price: 100 * id,
    longDescription: null,
    images: [],
    specs: [],
    status: 'ACTIVE',
    stockQuantity: 1,
    categories,
    averageRating: null,
    reviewCount: 0,
    createdAt: '2026-01-01T00:00:00',
    updatedAt: '2026-01-01T00:00:00',
    ...extra,
  };
}

describe('ProductService', () => {
  let service: ProductService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProductService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('sends repeated categoryId with summary in a single request', async () => {
    const result = firstValueFrom(service.search({ typeId: 5, technologyId: 2 }, 0));

    httpMock
      .expectOne(`${apiUrl('/products')}?categoryId=5&categoryId=2&summary&page=0&size=12`)
      .flush({ content: [], page: { size: 12, number: 0, totalElements: 0, totalPages: 0 } });

    expect((await result).content).toEqual([]);
  });

  it('uses a single categoryId with summary when only one dimension is set', async () => {
    const result = firstValueFrom(service.search({ technologyId: 2, name: 'a b' }, 0));

    httpMock
      .expectOne(`${apiUrl('/products')}?name=a%20b&categoryId=2&summary&page=0&size=12`)
      .flush({ content: [], page: { size: 12, number: 0, totalElements: 0, totalPages: 0 } });

    await result;
  });

  it('walks every page of products in the full format for the corridor', async () => {
    const result = firstValueFrom(service.all());

    httpMock.expectOne(`${apiUrl('/products')}?page=0&size=2000`).flush({
      content: [product(1, [])],
      page: { size: 2000, number: 0, totalElements: 2, totalPages: 2 },
    });
    httpMock.expectOne(`${apiUrl('/products')}?page=1&size=2000`).flush({
      content: [product(2, [])],
      page: { size: 2000, number: 1, totalElements: 2, totalPages: 2 },
    });

    expect((await result).map((item) => item.id)).toEqual([1, 2]);
  });

  it('requests reviews sorted by newest', async () => {
    const result = firstValueFrom(service.reviews(7, 0));

    httpMock.expectOne(`${apiUrl('/products/7/reviews')}?page=0&size=5&sort=createdAt,desc`).flush({
      productId: 7,
      averageRating: 4,
      reviews: { content: [], page: { size: 5, number: 0, totalElements: 0, totalPages: 0 } },
    });

    expect((await result).productId).toBe(7);
  });
});

describe('coverOf', () => {
  it('prefers coverImageUrl, then the first gallery image, then null', () => {
    const image = { id: 1, url: '/gallery.webp', altText: null, position: 0 };

    expect(coverOf(product(1, [], { images: [image] }))).toBe('/gallery.webp');
    expect(coverOf(product(1, []))).toBeNull();

    const summary = { coverImageUrl: '/cover.webp' } as ProductSummary;

    expect(coverOf(summary)).toBe('/cover.webp');
    expect(coverOf({ coverImageUrl: null } as ProductSummary)).toBeNull();
  });
});

describe('galleryOf', () => {
  it('returns the images sorted by position', () => {
    const first = { id: 1, url: '/a.webp', altText: null, position: 0 };
    const second = { id: 2, url: '/b.webp', altText: null, position: 1 };

    expect(galleryOf(product(1, [], { images: [second, first] }))).toEqual([first, second]);
    expect(galleryOf(product(1, []))).toEqual([]);
  });
});
