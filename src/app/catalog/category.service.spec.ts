import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { Category } from './catalog.models';
import { CategoryService } from './category.service';

function category(id: number, group?: Category['group']): Category {
  return { id, name: `Category ${id}`, description: null, group };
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

  it('splits by group when the categories carry it', async () => {
    const result = firstValueFrom(service.groups());

    httpMock
      .expectOne((request) => request.url === apiUrl('/categories'))
      .flush([category(1, 'VEHICLE_TYPE'), category(2, 'TECHNOLOGY'), category(5, 'VEHICLE_TYPE')]);

    const groups = await result;

    expect(groups.types.map((item) => item.id)).toEqual([1, 5]);
    expect(groups.technologies.map((item) => item.id)).toEqual([2]);
  });

  it('splits by the seeded technology ids when there is no group', async () => {
    const result = firstValueFrom(service.groups());

    httpMock
      .expectOne((request) => request.url === apiUrl('/categories'))
      .flush([category(1), category(2), category(3), category(4), category(5)]);

    const groups = await result;

    expect(groups.types.map((item) => item.id)).toEqual([1, 5]);
    expect(groups.technologies.map((item) => item.id)).toEqual([2, 3, 4]);
  });

  it('accepts a paginated response and caches the request', async () => {
    const first = firstValueFrom(service.groups());

    httpMock
      .expectOne((request) => request.url === apiUrl('/categories'))
      .flush({
        content: [category(1), category(2)],
        page: { size: 2, number: 0, totalElements: 2, totalPages: 1 },
      });

    await first;
    const second = await firstValueFrom(service.groups());

    expect(second.technologies.map((item) => item.id)).toEqual([2]);
  });

  it('reports whether the backend sends groups', async () => {
    const result = firstValueFrom(service.hasGroups());

    httpMock
      .expectOne((request) => request.url === apiUrl('/categories'))
      .flush([category(1, 'VEHICLE_TYPE')]);

    expect(await result).toBe(true);
  });
});
