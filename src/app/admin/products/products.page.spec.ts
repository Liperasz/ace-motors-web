import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiUrl } from '../../core/api/api-url';
import { AuthService } from '../../core/auth/auth.service';
import { ProductsPage } from './products.page';

const categories = [
  { id: 1, name: 'Moto', description: null, group: 'VEHICLE_TYPE', displayOrder: 1 },
  { id: 2, name: 'Elétrico', description: null, group: 'TECHNOLOGY', displayOrder: 1 },
];

function product(id: number, status: string, stockQuantity: number | null = 3) {
  return {
    id,
    name: `Produto ${id}`,
    price: 1500,
    status,
    stockQuantity,
    images: [],
    categories: [categories[0]],
  };
}

function pageOf(content: unknown[], totalPages = 1) {
  return { content, page: { size: 20, number: 0, totalElements: content.length, totalPages } };
}

describe('ProductsPage', () => {
  const authorities = signal<string[]>(['ROLE_REGISTER_PRODUCT']);
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;
  let requestedUrl = '';

  beforeEach(() => {
    authorities.set(['ROLE_REGISTER_PRODUCT']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'admin/produtos', component: ProductsPage }]),
        {
          provide: AuthService,
          useValue: {
            hasPermission: (...roles: string[]) =>
              roles.some((role) => authorities().includes(role)),
          },
        },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((container) => (container.innerHTML = ''));
  });

  // abre a página respondendo à lista e às categorias
  async function load(url = '/admin/produtos', rows: unknown[] = [product(1, 'ACTIVE')]) {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(url);

    await vi.waitFor(() => {
      httpMock.match(apiUrl('/categories') + '?size=2000').forEach((r) => r.flush(categories));
      const request = httpMock.match((r) => r.url === apiUrl('/products'));
      expect(request.length).toBeGreaterThan(0);
      requestedUrl = request.at(-1)!.request.urlWithParams;
      request.at(-1)!.flush(pageOf(rows));
    });
    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  function element(): HTMLElement {
    return harness.routeNativeElement as HTMLElement;
  }

  it('renders a row per product with price, stock and status labels', async () => {
    await load('/admin/produtos', [product(1, 'ACTIVE'), product(2, 'OUT_OF_STOCK', null)]);

    const rows = element().querySelectorAll('tbody tr');

    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Produto 1');
    expect(rows[0].textContent).toContain('Moto');
    expect(rows[0].textContent).toContain('Ativo');
    expect(rows[1].textContent).toContain('Esgotado');
    expect(rows[1].textContent).toContain('—');
  });

  it('loads the cover thumbnail from the api, not from the site', async () => {
    const withPhoto = {
      ...product(1, 'ACTIVE'),
      images: [
        { id: 2, url: '/uploads/products/back.webp', altText: null, position: 1 },
        { id: 1, url: '/uploads/products/front.webp', altText: null, position: 0 },
      ],
    };

    await load('/admin/produtos', [withPhoto]);

    const thumb = element().querySelector<HTMLImageElement>('.products__thumb')!;

    expect(thumb.getAttribute('src')).toBe(apiUrl('/uploads/products/front.webp'));
  });

  it('writes the status filter to the URL and requests the list with it', async () => {
    await load();
    const router = TestBed.inject(Router);

    const select = element().querySelector<HTMLSelectElement>('select[name="status"]')!;
    select.value = 'INACTIVE';
    select.dispatchEvent(new Event('change'));

    await vi.waitFor(() => {
      const request = httpMock.expectOne((r) => r.url === apiUrl('/products'));

      expect(request.request.urlWithParams).toBe(
        `${apiUrl('/products')}?status=INACTIVE&sort=name&page=0&size=20`,
      );
      request.flush(pageOf([]));
    });

    expect(router.url).toBe('/admin/produtos?status=INACTIVE');
  });

  it('debounces the name filter for 300 ms', async () => {
    await load();
    vi.useFakeTimers();

    const input = element().querySelector<HTMLInputElement>('input[name="name"]')!;
    input.value = 'aur';
    input.dispatchEvent(new Event('input'));

    await vi.advanceTimersByTimeAsync(200);
    httpMock.expectNone((r) => r.url === apiUrl('/products'));

    await vi.advanceTimersByTimeAsync(150);
    const request = httpMock.expectOne((r) => r.url === apiUrl('/products'));

    expect(request.request.urlWithParams).toContain('name=aur');
    request.flush(pageOf([]));
  });

  it('sends type and technology from the URL as repeated categoryId', async () => {
    await load('/admin/produtos?type=1&technology=2');

    expect(requestedUrl).toBe(
      `${apiUrl('/products')}?categoryId=1&categoryId=2&sort=name&page=0&size=20`,
    );
  });

  it('ignores a non-numeric type or technology in a hand-edited URL', async () => {
    await load('/admin/produtos?type=abc&technology=2');

    expect(requestedUrl).toBe(`${apiUrl('/products')}?categoryId=2&sort=name&page=0&size=20`);
  });

  it('changes the status through the dialog offering the other two statuses', async () => {
    await load();

    element().querySelector<HTMLButtonElement>('[data-action="status"]')!.click();
    TestBed.tick();

    const options = Array.from(document.querySelectorAll('am-status-dialog option')).map((option) =>
      option.textContent?.trim(),
    );

    expect(options).toEqual(['Inativo', 'Esgotado']);

    const textarea = document.querySelector<HTMLTextAreaElement>('am-status-dialog textarea')!;
    textarea.value = 'Fora de linha';
    textarea.dispatchEvent(new Event('input'));
    document.querySelector<HTMLButtonElement>('[data-submit]')!.click();

    const put = httpMock.expectOne(apiUrl('/products/1/status'));

    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ status: 'INACTIVE', notes: 'Fora de linha' });
    put.flush(product(1, 'INACTIVE'));

    // a lista é recarregada depois do sucesso
    await vi.waitFor(() => {
      httpMock.expectOne((r) => r.url === apiUrl('/products')).flush(pageOf([]));
    });
  });

  it('opens the history dialog in the order the API sent and loads more pages', async () => {
    await load();

    element().querySelector<HTMLButtonElement>('[data-action="history"]')!.click();

    const request = httpMock.expectOne(`${apiUrl('/products/1/status-history')}?page=0&size=20`);
    request.flush({
      ...pageOf(
        [
          {
            id: 1,
            previousStatus: null,
            newStatus: 'ACTIVE',
            changedById: 1,
            changedByName: 'Bia',
            notes: null,
            updateTime: '2026-01-01T10:00:00Z',
          },
          {
            id: 2,
            previousStatus: 'ACTIVE',
            newStatus: 'INACTIVE',
            changedById: 2,
            changedByName: 'Caio',
            notes: 'x',
            updateTime: '2026-02-01T10:00:00Z',
          },
        ].reverse(),
      ),
      page: { size: 20, number: 0, totalElements: 3, totalPages: 2 },
    });
    await vi.waitFor(() => {
      TestBed.tick();
      expect(document.querySelectorAll('am-status-history-dialog li').length).toBe(2);
    });

    const items = document.querySelectorAll('am-status-history-dialog li');

    expect(items[0].textContent).toContain('por Caio');
    expect(items[1].textContent).toContain('por Bia');

    document
      .querySelector<HTMLButtonElement>('am-status-history-dialog [data-action="load-more"]')!
      .click();
    httpMock.expectOne(`${apiUrl('/products/1/status-history')}?page=1&size=20`).flush({
      ...pageOf([
        {
          id: 0,
          previousStatus: null,
          newStatus: 'ACTIVE',
          changedById: 1,
          changedByName: 'Dani',
          notes: null,
          updateTime: '2025-12-01T10:00:00Z',
        },
      ]),
      page: { size: 20, number: 1, totalElements: 3, totalPages: 2 },
    });
    await vi.waitFor(() => {
      TestBed.tick();
      expect(document.querySelectorAll('am-status-history-dialog li').length).toBe(3);
    });

    expect(document.querySelector('am-status-history-dialog [data-action="load-more"]')).toBeNull();
  });

  it('navigates to the form on row click and from "Novo produto"', async () => {
    await load();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    element().querySelector<HTMLElement>('tbody tr')!.click();

    expect(navigate).toHaveBeenCalledWith(['/admin/produtos', 1]);
    expect(element().querySelector('a[href="/admin/produtos/novo"]')).not.toBeNull();
  });

  it('hides "Novo produto", "Status" and "Histórico" without ROLE_REGISTER_PRODUCT', async () => {
    authorities.set([]);
    await load();

    expect(element().textContent).not.toContain('Novo produto');
    expect(element().querySelector('[data-action="status"]')).toBeNull();
    expect(element().querySelector('[data-action="history"]')).toBeNull();
    expect(element().textContent).toContain('Editar');
  });
});
