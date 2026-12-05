import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiUrl } from '../../core/api/api-url';
import { OrdersPage } from './orders.page';

function order(id: number, status: string) {
  return {
    id,
    clientId: 7,
    clientName: `Cliente ${id}`,
    status,
    total: 1234,
    createdAt: '2026-03-05T12:00:00Z',
  };
}

function pageOf(content: unknown[]) {
  return { content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 } };
}

describe('OrdersPage', () => {
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;
  let requestedUrl = '';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'admin/pedidos', component: OrdersPage }]),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  async function load(url = '/admin/pedidos', rows: unknown[] = [order(1, 'PAID')]) {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(url);

    await vi.waitFor(() => {
      const request = httpMock.expectOne((r) => r.url === apiUrl('/orders'));
      requestedUrl = request.request.urlWithParams;
      request.flush(pageOf(rows));
    });
    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  function element(): HTMLElement {
    return harness.routeNativeElement as HTMLElement;
  }

  it('renders number, client, status label, total and creation date', async () => {
    await load('/admin/pedidos', [order(1, 'PAID'), order(2, 'SHIPPED')]);

    const rows = element().querySelectorAll('tbody tr');

    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('1');
    expect(rows[0].textContent).toContain('Cliente 1');
    expect(rows[0].textContent).toContain('Pago');
    expect(rows[0].textContent).toContain('R$1,234');
    expect(rows[0].textContent).toContain('05/03/2026');
    expect(rows[1].textContent).toContain('A caminho');
  });

  it('prefills the client filter from the query and sends it', async () => {
    await load('/admin/pedidos?clientId=7');

    const input = element().querySelector<HTMLInputElement>('input[name="clientId"]')!;

    expect(input.value).toBe('7');
    expect(requestedUrl).toContain('clientId=7');
  });

  it('requests the list with the typed client id after the debounce', async () => {
    await load();
    vi.useFakeTimers();

    const input = element().querySelector<HTMLInputElement>('input[name="clientId"]')!;
    input.value = '7';
    input.dispatchEvent(new Event('input'));

    await vi.advanceTimersByTimeAsync(350);
    const request = httpMock.expectOne((r) => r.url === apiUrl('/orders'));

    expect(request.request.params.get('clientId')).toBe('7');
    request.flush(pageOf([]));
    vi.useRealTimers();
  });

  it('writes the status filter to the URL and requests the list with it', async () => {
    await load();
    const router = TestBed.inject(Router);

    const select = element().querySelector<HTMLSelectElement>('select[name="status"]')!;
    select.value = 'SHIPPED';
    select.dispatchEvent(new Event('change'));

    await vi.waitFor(() => {
      const request = httpMock.expectOne((r) => r.url === apiUrl('/orders'));

      expect(request.request.params.get('status')).toBe('SHIPPED');
      request.flush(pageOf([]));
    });

    expect(router.url).toBe('/admin/pedidos?status=SHIPPED');
  });

  it('sends the date filters as yyyy-MM-dd', async () => {
    await load();

    const from = element().querySelector<HTMLInputElement>('input[name="from"]')!;
    from.value = '2026-03-01';
    from.dispatchEvent(new Event('input'));

    await vi.waitFor(() => {
      const request = httpMock.expectOne((r) => r.url === apiUrl('/orders'));

      expect(request.request.params.get('from')).toBe('2026-03-01');
      request.flush(pageOf([]));
    });
  });

  it('navigates to the detail on row click', async () => {
    await load();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    element().querySelector<HTMLElement>('tbody tr')!.click();

    expect(navigate).toHaveBeenCalledWith(['/admin/pedidos', 1]);
  });
});
