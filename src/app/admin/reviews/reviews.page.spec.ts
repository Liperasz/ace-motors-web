import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiUrl } from '../../core/api/api-url';
import { AuthService } from '../../core/auth/auth.service';
import { ReviewsPage } from './reviews.page';

function product(id: number, name: string) {
  return { id, name, price: 100, images: [], specs: [], categories: [], status: 'ACTIVE' };
}

function review(id: number) {
  return {
    id,
    productId: 7,
    productName: 'Moto X',
    clientName: `Maria Silva ${id}`,
    rating: 4,
    comment: `Gostei muito ${id}`,
    createdAt: '2026-12-02T15:00:00Z',
  };
}

function reviewsOf(content: unknown[], totalPages = 1) {
  return {
    productId: 7,
    averageRating: 4,
    reviews: {
      content,
      page: { size: 20, number: 0, totalElements: content.length, totalPages },
    },
  };
}

describe('ReviewsPage', () => {
  const authorities = signal<string[]>([]);
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    authorities.set(['ROLE_MODERATE_REVIEW']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'admin/avaliacoes', component: ReviewsPage }]),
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

  const element = () => harness.routeNativeElement as HTMLElement;

  async function open(url = '/admin/avaliacoes') {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(url);

    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  async function openWithProduct(content: unknown[] = [review(1)]) {
    await open('/admin/avaliacoes?productId=7');

    httpMock.expectOne(apiUrl('/products/7')).flush(product(7, 'Moto X'));
    httpMock.expectOne((r) => r.url === apiUrl('/products/7/reviews')).flush(reviewsOf(content));
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  async function type(value: string) {
    vi.useFakeTimers();
    const input = element().querySelector<HTMLInputElement>('input[name="product"]')!;

    input.value = value;
    input.dispatchEvent(new Event('input'));

    await vi.advanceTimersByTimeAsync(350);
  }

  it('asks for a product while none is chosen and requests no reviews', async () => {
    await open();

    expect(element().textContent).toContain('Escolha um produto');
    httpMock.expectNone((r) => r.url.endsWith('/reviews'));
  });

  it('preselects the product from the query, showing its name and its reviews', async () => {
    await openWithProduct();

    expect(element().querySelector<HTMLElement>('[data-product]')!.textContent).toContain('Moto X');

    const text = element().querySelector('[data-review]')!.textContent!;

    expect(text).toContain('Maria Silva 1');
    expect(text).toContain('Gostei muito 1');
    expect(text).toContain('02/12/2026');
    expect(element().querySelector('[data-review] [aria-label="4 de 5 estrelas"]')).not.toBeNull();
  });

  it('searches products by name and writes the chosen one to the query', async () => {
    await open();
    const router = TestBed.inject(Router);

    await type('moto');

    const search = httpMock.expectOne((r) => r.url === apiUrl('/products'));

    expect(search.request.params.get('name')).toBe('moto');
    search.flush({
      content: [product(7, 'Moto X'), product(8, 'Moto Y')],
      page: { size: 20, number: 0, totalElements: 2, totalPages: 1 },
    });
    vi.useRealTimers();
    harness.detectChanges();

    element().querySelectorAll<HTMLElement>('[data-option]')[0].click();

    await vi.waitFor(() => expect(router.url).toBe('/admin/avaliacoes?productId=7'));
  });

  it('works as a combobox: arrows highlight an option and Enter chooses it', async () => {
    await open();
    const router = TestBed.inject(Router);

    await type('moto');
    httpMock
      .expectOne((r) => r.url === apiUrl('/products'))
      .flush({
        content: [product(7, 'Moto X'), product(8, 'Moto Y')],
        page: { size: 20, number: 0, totalElements: 2, totalPages: 1 },
      });
    vi.useRealTimers();
    harness.detectChanges();

    const input = element().querySelector<HTMLInputElement>('#reviews-product')!;
    const press = (key: string) => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key }));
      harness.detectChanges();
    };

    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(element().querySelectorAll('[role="listbox"] [role="option"]').length).toBe(2);

    // desce duas vezes e sobe uma: fica na primeira opção
    press('ArrowDown');
    press('ArrowDown');
    press('ArrowUp');

    const active = input.getAttribute('aria-activedescendant')!;

    expect(element().querySelector(`#${active}`)?.textContent?.trim()).toBe('Moto X');
    expect(element().querySelector(`#${active}`)?.getAttribute('aria-selected')).toBe('true');

    press('Enter');

    await vi.waitFor(() => expect(router.url).toBe('/admin/avaliacoes?productId=7'));
  });

  it('closes the list with Escape', async () => {
    await open();

    await type('moto');
    httpMock
      .expectOne((r) => r.url === apiUrl('/products'))
      .flush({
        content: [product(7, 'Moto X')],
        page: { size: 20, number: 0, totalElements: 1, totalPages: 1 },
      });
    vi.useRealTimers();
    harness.detectChanges();

    const input = element().querySelector<HTMLInputElement>('#reviews-product')!;

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    harness.detectChanges();

    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(element().querySelectorAll('[role="option"]').length).toBe(0);
  });

  it('removes a review with the reason and reloads the list', async () => {
    await openWithProduct();

    element().querySelector<HTMLButtonElement>('[data-remove]')!.click();
    harness.detectChanges();
    await harness.fixture.whenStable();

    const textarea = document.querySelector<HTMLTextAreaElement>('textarea')!;

    textarea.value = 'Ofensivo';
    textarea.dispatchEvent(new Event('input'));
    document.querySelector<HTMLButtonElement>('[data-submit]')!.click();

    const request = httpMock.expectOne(apiUrl('/reviews/1'));

    expect(request.request.method).toBe('DELETE');
    expect(request.request.body).toEqual({ reason: 'Ofensivo' });
    request.flush(null);

    await vi.waitFor(() =>
      httpMock.expectOne((r) => r.url === apiUrl('/products/7/reviews')).flush(reviewsOf([])),
    );
  });

  it('needs the reason before removing', async () => {
    await openWithProduct();

    element().querySelector<HTMLButtonElement>('[data-remove]')!.click();
    harness.detectChanges();
    await harness.fixture.whenStable();
    document.querySelector<HTMLButtonElement>('[data-submit]')!.click();

    httpMock.expectNone(apiUrl('/reviews/1'));
    expect(document.querySelector('textarea')).not.toBeNull();
  });

  it('shows no remove button without ROLE_MODERATE_REVIEW', async () => {
    authorities.set([]);
    await openWithProduct();

    expect(element().querySelector('[data-remove]')).toBeNull();
  });

  it('paginates the reviews', async () => {
    await open('/admin/avaliacoes?productId=7');

    httpMock.expectOne(apiUrl('/products/7')).flush(product(7, 'Moto X'));
    httpMock
      .expectOne((r) => r.url === apiUrl('/products/7/reviews'))
      .flush(reviewsOf([review(1)], 3));
    harness.detectChanges();

    const next = Array.from(element().querySelectorAll('am-paginator button')).find((button) =>
      button.textContent!.includes('Próxima'),
    ) as HTMLButtonElement;

    next.click();

    await vi.waitFor(() => {
      const request = httpMock.expectOne((r) => r.url === apiUrl('/products/7/reviews'));

      expect(request.request.params.get('page')).toBe('1');
      request.flush(reviewsOf([review(2)], 3));
    });
  });

  it('goes back one page when the reloaded page is empty', async () => {
    const router = TestBed.inject(Router);

    await open('/admin/avaliacoes?productId=7&page=1');

    httpMock.expectOne(apiUrl('/products/7')).flush(product(7, 'Moto X'));
    httpMock
      .expectOne((r) => r.url === apiUrl('/products/7/reviews'))
      .flush({
        productId: 7,
        averageRating: 4,
        reviews: { content: [], page: { size: 20, number: 1, totalElements: 20, totalPages: 1 } },
      });

    await vi.waitFor(() => {
      const request = httpMock.expectOne((r) => r.url === apiUrl('/products/7/reviews'));

      expect(request.request.params.get('page')).toBe('0');
      request.flush(reviewsOf([review(1)]));
    });
    expect(router.url).toBe('/admin/avaliacoes?productId=7');
  });

  it('clears the list when the fetch fails', async () => {
    await openWithProduct();

    expect(element().querySelector('[data-review]')).not.toBeNull();

    TestBed.inject(Router).navigateByUrl('/admin/avaliacoes?productId=7&page=1');
    await vi.waitFor(() =>
      httpMock
        .expectOne((r) => r.url === apiUrl('/products/7/reviews'))
        .flush({}, { status: 500, statusText: 'Server Error' }),
    );
    harness.detectChanges();

    expect(element().querySelector('[data-review]')).toBeNull();
  });
});
