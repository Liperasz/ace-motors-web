import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LOCALE_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiUrl } from '../../core/api/api-url';
import { AuthService } from '../../core/auth/auth.service';
import { CouponsPage } from './coupons.page';

registerLocaleData(localePt);

function coupon(id: number, overrides: Record<string, unknown> = {}) {
  return {
    id,
    code: `CUPOM${id}`,
    type: 'PERCENTAGE',
    value: 10,
    startDate: '2026-12-01',
    expirationDate: '2026-12-31',
    maxUsage: 50,
    currentUsage: 3,
    active: true,
    ...overrides,
  };
}

function pageOf(content: unknown[]) {
  return { content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 } };
}

describe('CouponsPage', () => {
  const authorities = signal<string[]>([]);
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;
  let requestedParams = new URLSearchParams();

  beforeEach(() => {
    authorities.set(['ROLE_SEARCH_COUPON', 'ROLE_REGISTER_COUPON']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        provideRouter([{ path: 'admin/cupons', component: CouponsPage }]),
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

  async function load(url = '/admin/cupons', rows: unknown[] = [coupon(1)]) {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(url);

    await vi.waitFor(() => {
      const request = httpMock.expectOne((r) => r.url === apiUrl('/coupons'));
      requestedParams = new URLSearchParams(request.request.params.toString());
      request.flush(pageOf(rows));
    });
    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  const element = () => harness.routeNativeElement as HTMLElement;
  const toggle = () => element().querySelector<HTMLButtonElement>('[data-toggle]')!;

  it('renders code, type, value, validity, usage and the active toggle', async () => {
    await load('/admin/cupons', [
      coupon(1),
      coupon(2, { type: 'FIXED_VALUE', value: 500000.5, active: false }),
      coupon(3, { type: 'FIXED_VALUE', value: 500000 }),
      coupon(4, { type: 'FIXED_VALUE', value: 49.9 }),
      coupon(5, { value: 10.5 }),
    ]);

    const rows = element().querySelectorAll('tbody tr');
    const first = rows[0].textContent!;
    const second = rows[1].textContent!;

    expect(first).toContain('CUPOM1');
    expect(first).toContain('Percentual');
    expect(first).toContain('10%');
    expect(first).toContain('01/12/2026 a 31/12/2026');
    expect(first).toContain('3 de 50');
    expect(second).toContain('Valor fixo');
    expect(second).toMatch(/R\$\s?500\.000,50/);
    expect(rows[2].textContent).toMatch(/R\$\s?500\.000(?!,)/);
    expect(rows[3].textContent).toMatch(/R\$\s?49,90/);
    expect(rows[4].textContent).toContain('10,5%');
    expect(rows[0].querySelector('[data-toggle]')!.getAttribute('aria-checked')).toBe('true');
    expect(rows[1].querySelector('[data-toggle]')!.getAttribute('aria-checked')).toBe('false');
  });

  it('writes the active filter to the URL and requests the list with it', async () => {
    await load();
    const router = TestBed.inject(Router);
    const select = element().querySelector<HTMLSelectElement>('select[name="active"]')!;

    select.value = 'false';
    select.dispatchEvent(new Event('change'));

    await vi.waitFor(() => {
      const request = httpMock.expectOne((r) => r.url === apiUrl('/coupons'));

      expect(request.request.params.get('active')).toBe('false');
      request.flush(pageOf([]));
    });

    expect(router.url).toBe('/admin/cupons?active=false');
  });

  it('sends the valid-on date as yyyy-MM-dd', async () => {
    await load('/admin/cupons?validOn=2026-12-15');

    expect(requestedParams.get('validOn')).toBe('2026-12-15');
    expect(element().querySelector<HTMLInputElement>('input[name="validOn"]')!.value).toBe(
      '2026-12-15',
    );
  });

  it('debounces the code filter for 300 ms', async () => {
    await load();
    vi.useFakeTimers();

    const input = element().querySelector<HTMLInputElement>('input[name="code"]')!;
    input.value = 'NATAL';
    input.dispatchEvent(new Event('input'));

    await vi.advanceTimersByTimeAsync(200);
    httpMock.expectNone((r) => r.url === apiUrl('/coupons'));

    await vi.advanceTimersByTimeAsync(150);
    const request = httpMock.expectOne((r) => r.url === apiUrl('/coupons'));

    expect(request.request.params.get('code')).toBe('NATAL');
    request.flush(pageOf([]));
  });

  it('activates without asking and updates the row', async () => {
    await load('/admin/cupons', [coupon(1, { active: false })]);

    toggle().click();

    const put = httpMock.expectOne(apiUrl('/coupons/1/active'));

    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toBe(true);
    expect(document.querySelector('am-confirm-dialog')).toBeNull();

    put.flush(null);
    harness.detectChanges();

    expect(toggle().getAttribute('aria-checked')).toBe('true');
  });

  it('asks before deactivating and sends false once confirmed', async () => {
    await load();

    toggle().click();
    harness.detectChanges();
    await harness.fixture.whenStable();

    expect(document.querySelector('am-confirm-dialog')).not.toBeNull();
    httpMock.expectNone(apiUrl('/coupons/1/active'));

    document
      .querySelector<HTMLButtonElement>('am-confirm-dialog button:not([data-cancel])')!
      .click();

    await vi.waitFor(() => {
      const put = httpMock.expectOne(apiUrl('/coupons/1/active'));

      expect(put.request.body).toBe(false);
      put.flush(null);
    });
    harness.detectChanges();

    expect(toggle().getAttribute('aria-checked')).toBe('false');
  });

  it('keeps the coupon active when the confirmation is cancelled', async () => {
    await load();

    toggle().click();
    harness.detectChanges();
    await harness.fixture.whenStable();
    document.querySelector<HTMLButtonElement>('am-confirm-dialog [data-cancel]')!.click();
    await harness.fixture.whenStable();

    httpMock.expectNone(apiUrl('/coupons/1/active'));
    expect(toggle().getAttribute('aria-checked')).toBe('true');
  });

  it('disables the toggle while the request is in flight and keeps the state on failure', async () => {
    await load('/admin/cupons', [coupon(1, { active: false })]);

    toggle().click();
    harness.detectChanges();

    expect(toggle().disabled).toBe(true);

    httpMock
      .expectOne(apiUrl('/coupons/1/active'))
      .flush([{ userMessage: 'Falhou.' }], { status: 400, statusText: 'Bad Request' });
    harness.detectChanges();

    expect(toggle().disabled).toBe(false);
    expect(toggle().getAttribute('aria-checked')).toBe('false');
  });

  it('shows the toggle as read-only and no create button without ROLE_REGISTER_COUPON', async () => {
    authorities.set(['ROLE_SEARCH_COUPON']);
    await load();

    expect(toggle().disabled).toBe(true);
    expect(element().querySelector('[data-new]')).toBeNull();
  });

  it('shows the create button with ROLE_REGISTER_COUPON and opens the form on row click', async () => {
    await load();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    expect(element().querySelector('[data-new]')).not.toBeNull();

    element().querySelector<HTMLElement>('tbody tr')!.click();

    expect(navigate).toHaveBeenCalledWith(['/admin/cupons', 1]);
  });
});
