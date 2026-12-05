import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { Category } from './catalog.models';
import { CategoryService } from './category.service';

function page(content: Category[], number = 0, totalPages = 1) {
  return { content, page: { size: 2000, number, totalElements: content.length, totalPages } };
}

function category(id: number, group: Category['group'], displayOrder: number | null = 1): Category {
  return { id, name: `Category ${id}`, description: null, group, displayOrder };
}

describe('CategoryService', () => {
  let service: CategoryService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CategoryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('returns only vehicle types sorted by display order', async () => {
    const result = firstValueFrom(service.types());

    httpMock
      .expectOne((request) => request.url === apiUrl('/categories'))
      .flush(
        page([
          category(1, 'VEHICLE_TYPE', 2),
          category(2, 'TECHNOLOGY', 1),
          category(5, 'VEHICLE_TYPE', 1),
        ]),
      );

    expect((await result).map((item) => item.id)).toEqual([5, 1]);
  });

  it('returns only technologies sorted by display order', async () => {
    const result = firstValueFrom(service.technologies());

    httpMock
      .expectOne((request) => request.url === apiUrl('/categories'))
      .flush(
        page([
          category(2, 'TECHNOLOGY', null),
          category(1, 'VEHICLE_TYPE', 1),
          category(4, 'TECHNOLOGY', 1),
          category(3, 'TECHNOLOGY', 2),
        ]),
      );

    expect((await result).map((item) => item.id)).toEqual([4, 3, 2]);
  });

  it('asks the API for sorted pages, fetches all of them and caches the result', async () => {
    const first = firstValueFrom(service.types());

    const page0 = httpMock.expectOne((request) => request.url === apiUrl('/categories'));
    expect(page0.request.params.get('page')).toBe('0');
    expect(page0.request.params.get('size')).toBe('2000');
    expect(page0.request.params.get('sort')).toBe('displayOrder,asc');
    page0.flush(page([category(1, 'VEHICLE_TYPE', 1)], 0, 2));

    const page1 = httpMock.expectOne((request) => request.url === apiUrl('/categories'));
    expect(page1.request.params.get('page')).toBe('1');
    page1.flush(page([category(2, 'TECHNOLOGY', 1)], 1, 2));

    await first;
    const second = await firstValueFrom(service.technologies());

    expect(second.map((item) => item.id)).toEqual([2]);
  });
});
