import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../core/api/api-url';
import { SalesByCategory, SalesByDay, SalesByProduct } from '../admin.models';
import { ReportService } from './report.service';

const PDF_BYTES = '%PDF-1.4';

describe('ReportService', () => {
  let service: ReportService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReportService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('loads the sales by day with from and to', async () => {
    const days: SalesByDay[] = [{ day: '2026-12-01', orders: 2, total: 300 }];
    const result = firstValueFrom(service.byDay('2026-12-01', '2026-12-04'));

    httpMock
      .expectOne(`${apiUrl('/reports/sales/by-day')}?from=2026-12-01&to=2026-12-04`)
      .flush(days);

    expect(await result).toEqual(days);
  });

  it('omits from and to when the period is not given', async () => {
    const result = firstValueFrom(service.byDay());

    httpMock.expectOne(apiUrl('/reports/sales/by-day')).flush([]);

    expect(await result).toEqual([]);
  });

  it('loads the sales by category with from and to', async () => {
    const categories: SalesByCategory[] = [
      { categoryId: 5, categoryName: 'Elétrica', quantity: 2, total: 200 },
    ];
    const result = firstValueFrom(service.byCategory('2026-12-01', '2026-12-04'));

    httpMock
      .expectOne(`${apiUrl('/reports/sales/by-category')}?from=2026-12-01&to=2026-12-04`)
      .flush(categories);

    expect(await result).toEqual(categories);
  });

  it('loads the sales by product with only the to date', async () => {
    const products: SalesByProduct[] = [
      { productId: 4, productName: 'Moto', quantity: 1, total: 100 },
    ];
    const result = firstValueFrom(service.byProduct(undefined, '2026-12-04'));

    httpMock.expectOne(`${apiUrl('/reports/sales/by-product')}?to=2026-12-04`).flush(products);

    expect(await result).toEqual(products);
  });

  it('downloads the PDF as a blob and reads the file name from Content-Disposition', async () => {
    const result = firstValueFrom(service.pdf('2026-12-01', '2026-12-04'));

    const request = httpMock.expectOne(
      `${apiUrl('/reports/sales/pdf')}?from=2026-12-01&to=2026-12-04`,
    );
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob([PDF_BYTES], { type: 'application/pdf' }), {
      headers: { 'Content-Disposition': 'attachment; filename="vendas-2026-12.pdf"' },
    });

    const { blob, fileName } = await result;
    expect(fileName).toBe('vendas-2026-12.pdf');
    expect(blob.type).toBe('application/pdf');
  });

  it('reads an RFC 5987 file name from Content-Disposition', async () => {
    const result = firstValueFrom(service.pdf());

    httpMock
      .expectOne(apiUrl('/reports/sales/pdf'))
      .flush(new Blob([PDF_BYTES], { type: 'application/pdf' }), {
        headers: { 'Content-Disposition': "attachment; filename*=UTF-8''vendas%20dezembro.pdf" },
      });

    expect((await result).fileName).toBe('vendas dezembro.pdf');
  });

  it('falls back to sales.pdf when the response has no file name', async () => {
    const result = firstValueFrom(service.pdf());

    httpMock
      .expectOne(apiUrl('/reports/sales/pdf'))
      .flush(new Blob([PDF_BYTES], { type: 'application/pdf' }));

    expect((await result).fileName).toBe('sales.pdf');
  });

  it('reads the userMessage out of a JSON error hidden in a blob', async () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: new Blob([JSON.stringify([{ userMessage: 'O período passa de 366 dias.' }])], {
        type: 'application/json',
      }),
    });

    expect(await service.readBlobError(error)).toEqual(['O período passa de 366 dias.']);
  });

  it('falls back to a generic message when the blob is not JSON', async () => {
    const error = new HttpErrorResponse({
      status: 500,
      error: new Blob(['<html>erro</html>'], { type: 'text/html' }),
    });

    expect(await service.readBlobError(error)).toEqual([
      'Algo deu errado do nosso lado. Tente novamente.',
    ]);
  });
});
