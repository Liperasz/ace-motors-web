import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../core/api/api-url';
import { Category } from '../../catalog/catalog.models';
import { CategoryRequest } from '../admin.models';
import { CategoryAdminService } from './category-admin.service';

const category: Category = {
  id: 3,
  name: 'Elétrica',
  description: null,
  group: 'TECHNOLOGY',
  displayOrder: 1,
};

const body: CategoryRequest = {
  name: 'Elétrica',
  group: 'TECHNOLOGY',
  displayOrder: 1,
  specTemplate: ['Potência', 'Torque'],
};

describe('CategoryAdminService', () => {
  let service: CategoryAdminService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CategoryAdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists every category sorted by group and display order, unwrapping the page', async () => {
    const result = firstValueFrom(service.list());

    httpMock.expectOne(`${apiUrl('/categories')}?sort=group,displayOrder&size=2000`).flush({
      content: [category],
      page: { size: 2000, number: 0, totalElements: 1, totalPages: 1 },
    });

    expect(await result).toEqual([category]);
  });

  it('gets a category with GET /categories/{id}', async () => {
    const result = firstValueFrom(service.get(3));

    const request = httpMock.expectOne(apiUrl('/categories/3'));
    expect(request.request.method).toBe('GET');
    request.flush(category);

    expect((await result).name).toBe('Elétrica');
  });

  it('creates with POST /categories sending the whole body', async () => {
    const result = firstValueFrom(service.create(body));

    const request = httpMock.expectOne(apiUrl('/categories'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush(category);

    await result;
  });

  it('updates with PUT /categories/{id} sending the whole body', async () => {
    const result = firstValueFrom(service.update(3, body));

    const request = httpMock.expectOne(apiUrl('/categories/3'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(body);
    request.flush(category);

    await result;
  });

  it('removes with DELETE /categories/{id}', async () => {
    const result = firstValueFrom(service.remove(3));

    const request = httpMock.expectOne(apiUrl('/categories/3'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    await result;
  });

  it('loads the spec template with GET /categories/{id}/spec-template', async () => {
    const result = firstValueFrom(service.specTemplate(3));

    httpMock.expectOne(apiUrl('/categories/3/spec-template')).flush(['Potência', 'Torque']);

    expect(await result).toEqual(['Potência', 'Torque']);
  });
});
