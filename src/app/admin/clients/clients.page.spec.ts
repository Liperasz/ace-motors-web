import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiUrl } from '../../core/api/api-url';
import { ClientsPage } from './clients.page';

function client(id: number, status: string) {
  return {
    id,
    name: `Cliente ${id}`,
    email: `cliente${id}@exemplo.com`,
    status,
    deactivatedAt: null,
    anonymizedAt: null,
    createdAt: '2026-03-05T12:00:00Z',
    updatedAt: '2026-03-05T12:00:00Z',
  };
}

function pageOf(content: unknown[]) {
  return { content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 } };
}

describe('ClientsPage', () => {
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;
  let requestedUrl = '';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'admin/clientes', component: ClientsPage }]),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function load(url = '/admin/clientes', rows: unknown[] = [client(1, 'ACTIVE')]) {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(url);

    await vi.waitFor(() => {
      const request = httpMock.expectOne((r) => r.url === apiUrl('/clients'));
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

  it('renders name, e-mail, status label and the member-since date', async () => {
    await load('/admin/clientes', [client(1, 'ACTIVE'), client(2, 'BLOCKED')]);

    const rows = element().querySelectorAll('tbody tr');

    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Cliente 1');
    expect(rows[0].textContent).toContain('cliente1@exemplo.com');
    expect(rows[0].textContent).toContain('Ativo');
    expect(rows[0].textContent).toContain('05/03/2026');
    expect(rows[1].textContent).toContain('Bloqueado');
  });

  it('writes the status filter to the URL and requests the list with it', async () => {
    await load();
    const router = TestBed.inject(Router);

    const select = element().querySelector<HTMLSelectElement>('select[name="status"]')!;
    select.value = 'BLOCKED';
    select.dispatchEvent(new Event('change'));

    await vi.waitFor(() => {
      const request = httpMock.expectOne((r) => r.url === apiUrl('/clients'));

      expect(request.request.params.get('status')).toBe('BLOCKED');
      request.flush(pageOf([]));
    });

    expect(router.url).toBe('/admin/clientes?status=BLOCKED');
  });

  it('sends no status param for "Todos"', async () => {
    await load();

    expect(requestedUrl).not.toContain('status=');
  });

  it('debounces the name and e-mail filters for 300 ms', async () => {
    await load();
    vi.useFakeTimers();

    const input = element().querySelector<HTMLInputElement>('input[name="email"]')!;
    input.value = 'ana@';
    input.dispatchEvent(new Event('input'));

    await vi.advanceTimersByTimeAsync(200);
    httpMock.expectNone((r) => r.url === apiUrl('/clients'));

    await vi.advanceTimersByTimeAsync(150);
    const request = httpMock.expectOne((r) => r.url === apiUrl('/clients'));

    expect(request.request.params.get('email')).toBe('ana@');
    request.flush(pageOf([]));
  });

  it('navigates to the detail on row click', async () => {
    await load();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    element().querySelector<HTMLElement>('tbody tr')!.click();

    expect(navigate).toHaveBeenCalledWith(['/admin/clientes', 1]);
  });
});
