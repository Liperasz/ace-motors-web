import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../core/api/api-url';
import { Product } from '../../catalog/catalog.models';
import { ProductRequest, ProductStatusChange, ProductStatusRequest } from '../admin.models';
import { AdminProductService } from './admin-product.service';

const product = { id: 4, name: 'Moto' } as Product;

const body: ProductRequest = {
  name: 'Moto',
  price: 1000,
  categoryIds: [5, 2],
  specs: [{ label: 'Potência', value: '2 cv' }],
};

const emptyPage = { content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } };

describe('AdminProductService', () => {
  let service: AdminProductService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AdminProductService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('searches the full format sorted by name and omits empty filters', async () => {
    const result = firstValueFrom(
      service.search({ name: 'a b', categoryId: 5, status: '' as never }, 1),
    );

    httpMock
      .expectOne(`${apiUrl('/products')}?name=a%20b&categoryId=5&sort=name&page=1&size=20`)
      .flush(emptyPage);

    expect((await result).content).toEqual([]);
  });

  it('sends the status filter when it is set', async () => {
    const result = firstValueFrom(service.search({ status: 'INACTIVE' }, 0));

    httpMock
      .expectOne(`${apiUrl('/products')}?status=INACTIVE&sort=name&page=0&size=20`)
      .flush(emptyPage);

    await result;
  });

  it('repeats categoryId when several categories are given', async () => {
    const result = firstValueFrom(service.search({ categoryId: [5, 2] }, 0));

    httpMock
      .expectOne(`${apiUrl('/products')}?categoryId=5&categoryId=2&sort=name&page=0&size=20`)
      .flush(emptyPage);

    await result;
  });

  it('gets a product with GET /products/{id}', async () => {
    const result = firstValueFrom(service.get(4));

    const request = httpMock.expectOne(apiUrl('/products/4'));
    expect(request.request.method).toBe('GET');
    request.flush(product);

    expect((await result).name).toBe('Moto');
  });

  it('creates with POST /products sending the whole body', async () => {
    const result = firstValueFrom(service.create(body));

    const request = httpMock.expectOne(apiUrl('/products'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush(product);

    await result;
  });

  it('updates with PUT /products/{id} sending the whole body', async () => {
    const result = firstValueFrom(service.update(4, body));

    const request = httpMock.expectOne(apiUrl('/products/4'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(body);
    request.flush(product);

    await result;
  });

  it('removes with DELETE /products/{id}', async () => {
    const result = firstValueFrom(service.remove(4));

    const request = httpMock.expectOne(apiUrl('/products/4'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    await result;
  });

  it('changes the status with PUT /products/{id}/status', async () => {
    const statusBody: ProductStatusRequest = { status: 'OUT_OF_STOCK', notes: 'estoque zerado' };
    const result = firstValueFrom(service.changeStatus(4, statusBody));

    const request = httpMock.expectOne(apiUrl('/products/4/status'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(statusBody);
    request.flush(product);

    await result;
  });

  it('loads the status history paged with GET /products/{id}/status-history', async () => {
    const change: ProductStatusChange = {
      id: 1,
      previousStatus: null,
      newStatus: 'ACTIVE',
      changedById: null,
      changedByName: null,
      notes: null,
      updateTime: '2026-01-01T00:00:00Z',
    };
    const result = firstValueFrom(service.history(4));

    httpMock.expectOne(`${apiUrl('/products/4/status-history')}?page=0&size=20`).flush({
      content: [change],
      page: { size: 20, number: 0, totalElements: 1, totalPages: 1 },
    });

    expect((await result).content).toEqual([change]);
  });

  it('uploads an image as multipart with the file and alt text', async () => {
    const file = new File(['x'], 'capa.webp', { type: 'image/webp' });
    const result = firstValueFrom(service.addImage(4, file, 'Frente'));

    const request = httpMock.expectOne(apiUrl('/products/4/images'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect((request.request.body as FormData).get('file')).toEqual(file);
    expect((request.request.body as FormData).get('altText')).toBe('Frente');
    request.flush({ id: 9, url: '/uploads/x.webp', altText: 'Frente', position: 0 });

    await result;
  });

  it('uploads an image without the altText field when none is given', async () => {
    const file = new File(['x'], 'capa.webp', { type: 'image/webp' });
    const result = firstValueFrom(service.addImage(4, file));

    const request = httpMock.expectOne(apiUrl('/products/4/images'));
    expect((request.request.body as FormData).has('altText')).toBe(false);
    request.flush({ id: 9, url: '/uploads/x.webp', altText: null, position: 0 });

    await result;
  });

  it('removes an image with DELETE /products/{id}/images/{imageId}', async () => {
    const result = firstValueFrom(service.removeImage(4, 9));

    const request = httpMock.expectOne(apiUrl('/products/4/images/9'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    await result;
  });

  it('reorders the gallery with PUT /products/{id}/images/order sending the ids', async () => {
    const result = firstValueFrom(service.reorderImages(4, [3, 1, 2]));

    const request = httpMock.expectOne(apiUrl('/products/4/images/order'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ imageIds: [3, 1, 2] });
    request.flush(null);

    await result;
  });
});
