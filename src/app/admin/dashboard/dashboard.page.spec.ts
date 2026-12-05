import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiUrl } from '../../core/api/api-url';
import { ToastService } from '../../core/toast/toast.service';
import { DashboardPage } from './dashboard.page';
import { ReportService } from './report.service';

const DAYS = [
  { day: '2026-12-01', orders: 2, total: 300 },
  { day: '2026-12-02', orders: 3, total: 900 },
];
const CATEGORIES = [{ categoryId: 1, categoryName: 'Sedan', quantity: 5, total: 1200 }];
const PRODUCTS = [
  { productId: 1, productName: 'Aurora', quantity: 1, total: 200 },
  { productId: 2, productName: 'Zênite', quantity: 4, total: 1000 },
];

describe('DashboardPage', () => {
  // o jsdom não tem canvas; o gráfico real é pulado e os testes olham a tabela escondida
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'admin/painel', component: DashboardPage }]),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  function element(): HTMLElement {
    return harness.routeNativeElement as HTMLElement;
  }

  async function settle() {
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  async function load(url = '/admin/painel?from=2026-12-01&to=2026-12-05') {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(url);

    await vi.waitFor(() => {
      httpMock.expectOne((r) => r.url === apiUrl('/reports/sales/by-day')).flush(DAYS);
    });
    httpMock.expectOne((r) => r.url === apiUrl('/reports/sales/by-category')).flush(CATEGORIES);
    httpMock.expectOne((r) => r.url === apiUrl('/reports/sales/by-product')).flush(PRODUCTS);
    await navigation;
    await settle();
  }

  it('sends from and to on the three report requests', async () => {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/painel?from=2026-12-01&to=2026-12-05');
    const query = '?from=2026-12-01&to=2026-12-05';

    await vi.waitFor(() => {
      httpMock.expectOne(`${apiUrl('/reports/sales/by-day')}${query}`).flush(DAYS);
    });
    httpMock.expectOne(`${apiUrl('/reports/sales/by-category')}${query}`).flush(CATEGORIES);
    httpMock.expectOne(`${apiUrl('/reports/sales/by-product')}${query}`).flush(PRODUCTS);
    await navigation;
  });

  it('defaults to the first day of the month until today', async () => {
    // só o Date é simulado; o resto do relógio segue real para o waitFor
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 5, 12));

    try {
      await load('/admin/painel');
    } finally {
      vi.useRealTimers();
    }

    expect((element().querySelector('#dashboard-from') as HTMLInputElement).value).toBe(
      '2026-12-01',
    );
    expect((element().querySelector('#dashboard-to') as HTMLInputElement).value).toBe('2026-12-05');
  });

  it('sums revenue, orders and average ticket', async () => {
    await load();

    const values = Array.from(element().querySelectorAll('.dashboard__total dd')).map((value) =>
      value.textContent?.trim(),
    );

    expect(values).toEqual(['R$1,200', '5', 'R$240']);
  });

  it('shows the product table sorted by total, highest first', async () => {
    await load();

    const names = Array.from(
      element().querySelectorAll('am-data-table tbody tr td:first-child'),
    ).map((cell) => cell.textContent?.trim());

    expect(names).toEqual(['Zênite', 'Aurora']);
  });

  it('fills the total column of the product table', async () => {
    await load();

    const totals = Array.from(
      element().querySelectorAll('am-data-table tbody tr td:last-child'),
    ).map((cell) => cell.textContent?.trim());

    expect(totals.every((total) => total?.startsWith('R$'))).toBe(true);
  });

  it('refuses a 400-day range without any request', async () => {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/painel?from=2026-01-01&to=2027-02-04');
    await settle();

    httpMock.expectNone((r) => r.url.includes('/reports/'));
    expect(element().textContent).toContain('Escolha um período de até 366 dias.');
  });

  it('refuses a start date after the end date', async () => {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/painel?from=2026-12-05&to=2026-12-01');
    await settle();

    httpMock.expectNone((r) => r.url.includes('/reports/'));
    expect(element().textContent).toContain('Escolha um período de até 366 dias.');
  });

  it('applies a preset by writing both dates to the query', async () => {
    await load();

    const buttons = Array.from(element().querySelectorAll<HTMLButtonElement>('.dashboard__preset'));
    const thisYear = buttons.find((button) => button.textContent?.includes('Este ano'));

    thisYear?.click();

    await vi.waitFor(() => {
      const request = httpMock.expectOne((r) => r.url === apiUrl('/reports/sales/by-day'));

      expect(request.request.params.get('from')).toMatch(/^\d{4}-01-01$/);
      request.flush([]);
    });
    httpMock.expectOne((r) => r.url === apiUrl('/reports/sales/by-category')).flush([]);
    httpMock.expectOne((r) => r.url === apiUrl('/reports/sales/by-product')).flush([]);
  });

  describe('pdf download', () => {
    it('re-enables the button even when reading the error fails', async () => {
      await load();
      const service = TestBed.inject(ReportService);

      vi.spyOn(service, 'readBlobError').mockRejectedValue(new Error('boom'));
      const button = () => element().querySelector('.dashboard__pdf') as HTMLButtonElement;

      button().click();
      httpMock
        .expectOne((r) => r.url === apiUrl('/reports/sales/pdf'))
        .flush(new Blob(['x']), { status: 500, statusText: 'Server Error' });

      await vi.waitFor(() => {
        harness.detectChanges();
        expect(button().disabled).toBe(false);
      });
    });

    let clicked: HTMLAnchorElement | null;

    beforeEach(() => {
      clicked = null;
      URL.createObjectURL = vi.fn(() => 'blob:report');
      URL.revokeObjectURL = vi.fn();
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        clicked = this;
      });
    });

    afterEach(() => vi.restoreAllMocks());

    function pdfButton(): HTMLButtonElement {
      return element().querySelector('.dashboard__pdf') as HTMLButtonElement;
    }

    it('downloads with the file name from Content-Disposition and revokes the url', async () => {
      await load();
      pdfButton().click();
      harness.detectChanges();

      expect(pdfButton().disabled).toBe(true);

      httpMock
        .expectOne((r) => r.url === apiUrl('/reports/sales/pdf'))
        .flush(new Blob(['%PDF']), {
          headers: { 'Content-Disposition': 'attachment; filename="vendas-dezembro.pdf"' },
        });
      await settle();

      expect(clicked?.download).toBe('vendas-dezembro.pdf');
      expect(clicked?.href).toContain('blob:report');
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:report');
      expect(pdfButton().disabled).toBe(false);
    });

    it('shows the userMessage read from a JSON blob error', async () => {
      await load();
      const toast = TestBed.inject(ToastService);
      const show = vi.spyOn(toast, 'show');

      pdfButton().click();
      httpMock
        .expectOne((r) => r.url === apiUrl('/reports/sales/pdf'))
        .flush(new Blob([JSON.stringify([{ userMessage: 'Período inválido para o PDF.' }])]), {
          status: 400,
          statusText: 'Bad Request',
        });

      await vi.waitFor(() => expect(show).toHaveBeenCalled());
      expect(show.mock.calls[0][0]).toBe('Período inválido para o PDF.');
      expect(clicked).toBeNull();
      expect(pdfButton().disabled).toBe(false);
    });
  });

  it('reports a failed load through the toast', async () => {
    const toast = TestBed.inject(ToastService);
    const show = vi.spyOn(toast, 'show');

    harness = await RouterTestingHarness.create();
    void harness.navigateByUrl('/admin/painel?from=2026-12-01&to=2026-12-05');

    await vi.waitFor(() => {
      httpMock
        .expectOne((r) => r.url === apiUrl('/reports/sales/by-day'))
        .flush([{ userMessage: 'Falhou.' }], { status: 400, statusText: 'Bad Request' });
    });
    httpMock.match((r) => r.url.includes('/reports/'));

    await vi.waitFor(() => expect(show).toHaveBeenCalledWith('Falhou.', 'error'));
  });
});
