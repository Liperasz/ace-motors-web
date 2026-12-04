import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { Category, Product, ProductSummary } from './catalog.models';
import { galleryOf, coverOf, ProductService } from './product.service';

function category(id: number, group?: Category['group']): Category {
  return { id, name: `Category ${id}`, description: null, group };
}

function product(id: number, categories: Category[], extra: Partial<Product> = {}): Product {
  return {
    id,
    name: `Product ${id}`,
    description: null,
    price: 100 * id,
    imageUrl: null,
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

function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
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

  function flushCategories(categories: Category[]): void {
    httpMock.expectOne((request) => request.url === apiUrl('/categories')).flush(categories);
  }

  it('sends repeated categoryId with summary when the categories carry groups', async () => {
    const result = firstValueFrom(service.search({ typeId: 5, technologyId: 2 }, 0));

    flushCategories([category(5, 'VEHICLE_TYPE'), category(2, 'TECHNOLOGY')]);
    await settle();

    const request = httpMock.expectOne(
      `${apiUrl('/products')}?categoryId=5&categoryId=2&summary&page=0&size=12`,
    );

    request.flush({ content: [], page: { size: 12, number: 0, totalElements: 0, totalPages: 0 } });

    expect((await result).content).toEqual([]);
  });

  it('filters technology on the client when the categories have no group', async () => {
    const car = category(5);
    const electric = category(2);
    const combustion = category(3);
    const products = [
      product(1, [car, electric]),
      product(2, [car, combustion]),
      product(3, [car, electric]),
      product(4, [car, electric]),
    ];
    const result = firstValueFrom(service.search({ typeId: 5, technologyId: 2 }, 1, 2));

    flushCategories([category(5), category(2)]);
    await settle();

    const request = httpMock.expectOne(`${apiUrl('/products')}?categoryId=5&size=2000`);

    request.flush({
      content: products,
      page: { size: 2000, number: 0, totalElements: 4, totalPages: 1 },
    });

    const page = await result;

    expect(page.content.map((item) => item.id)).toEqual([4]);
    expect(page.page).toEqual({ size: 2, number: 1, totalElements: 3, totalPages: 2 });
  });

  it('uses a single categoryId with summary when only one dimension is set', async () => {
    const result = firstValueFrom(service.search({ technologyId: 2, name: 'a b' }, 0));

    flushCategories([category(2)]);
    await settle();

    httpMock
      .expectOne(`${apiUrl('/products')}?name=a%20b&categoryId=2&summary&page=0&size=12`)
      .flush({ content: [], page: { size: 12, number: 0, totalElements: 0, totalPages: 0 } });

    await result;
  });

  it('loads every product in the full format', async () => {
    const result = firstValueFrom(service.all());

    httpMock
      .expectOne(`${apiUrl('/products')}?size=2000`)
      .flush({
        content: [product(1, [])],
        page: { size: 2000, number: 0, totalElements: 1, totalPages: 1 },
      });

    expect((await result).map((item) => item.id)).toEqual([1]);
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
  it('prefers coverImageUrl, then the first gallery image, then imageUrl', () => {
    const image = { id: 1, url: '/gallery.webp', altText: null, position: 0 };

    expect(coverOf({ ...product(1, []), imageUrl: '/old.webp', images: [image] })).toBe(
      '/gallery.webp',
    );
    expect(coverOf({ ...product(1, []), imageUrl: '/old.webp' })).toBe('/old.webp');
    expect(coverOf({ ...product(1, []), images: [] })).toBeNull();

    const summary = { coverImageUrl: '/cover.webp', imageUrl: '/old.webp' } as ProductSummary;

    expect(coverOf(summary)).toBe('/cover.webp');
  });
});

describe('galleryOf', () => {
  it('returns the images, a single legacy item, or an empty list', () => {
    const image = { id: 1, url: '/gallery.webp', altText: null, position: 0 };

    expect(galleryOf(product(1, [], { images: [image] }))).toEqual([image]);
    expect(galleryOf(product(1, [], { imageUrl: '/old.webp' }))[0].url).toBe('/old.webp');
    expect(galleryOf(product(1, []))).toEqual([]);
  });
});
