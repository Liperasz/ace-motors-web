import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiUrl } from '../../core/api/api-url';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../core/toast/toast.service';
import { unsavedChangesGuard } from '../shared/unsaved-changes.guard';
import { CouponFormPage } from './coupon-form.page';

const existing = {
  id: 4,
  code: 'NATAL10',
  type: 'PERCENTAGE',
  value: 10,
  startDate: '2026-12-01',
  expirationDate: '2026-12-31',
  maxUsage: 50,
  currentUsage: 3,
  active: true,
};

describe('CouponFormPage', () => {
  const authorities = signal<string[]>([]);
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    authorities.set(['ROLE_REGISTER_COUPON', 'ROLE_REMOVE_COUPON']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: 'admin/cupons/novo',
            component: CouponFormPage,
            canDeactivate: [unsavedChangesGuard],
          },
          {
            path: 'admin/cupons/:id',
            component: CouponFormPage,
            canDeactivate: [unsavedChangesGuard],
          },
          { path: 'admin/cupons', component: CouponFormPage },
        ]),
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
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((container) => (container.innerHTML = ''));
  });

  const element = () => harness.routeNativeElement as HTMLElement;

  async function open(url: string) {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  async function openEditing() {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/cupons/4');

    await vi.waitFor(() => httpMock.expectOne(apiUrl('/coupons/4')).flush(existing));
    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  async function type(name: string, value: string, event = 'input') {
    const input = element().querySelector<HTMLInputElement | HTMLSelectElement>(
      `[name="${name}"]`,
    )!;

    input.value = value;
    input.dispatchEvent(new Event(event));
    await harness.fixture.whenStable();
  }

  async function fillValid() {
    await type('code', 'natal10');
    await type('type', 'PERCENTAGE', 'change');
    await type('value', '10');
    await type('startDate', '2026-12-01');
    await type('expirationDate', '2026-12-31');
    await type('maxUsage', '50');
  }

  const save = () => element().querySelector<HTMLButtonElement>('[data-save]')!.click();

  it('creates a coupon sending the uppercased code and yyyy-MM-dd dates', async () => {
    await open('/admin/cupons/novo');
    const router = TestBed.inject(Router);
    const toast = TestBed.inject(ToastService);

    await fillValid();
    element().querySelector('[name="code"]')!.dispatchEvent(new Event('blur'));
    save();

    const post = httpMock.expectOne(apiUrl('/coupons'));

    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({
      code: 'NATAL10',
      type: 'PERCENTAGE',
      value: 10,
      startDate: '2026-12-01',
      expirationDate: '2026-12-31',
      maxUsage: 50,
    });
    post.flush({ ...existing, id: 9 });

    await vi.waitFor(() => expect(router.url).toBe('/admin/cupons/9'));
    expect(toast.toasts().at(-1)?.message).toBe('Cupom salvo.');

    httpMock.match(apiUrl('/coupons/9')).forEach((request) => request.flush(existing));
  });

  it('uppercases the code on blur', async () => {
    await open('/admin/cupons/novo');

    await type('code', 'natal10');
    element().querySelector('[name="code"]')!.dispatchEvent(new Event('blur'));

    expect(element().querySelector<HTMLInputElement>('[name="code"]')!.value).toBe('NATAL10');
  });

  it('rejects a percentage above 100', async () => {
    await open('/admin/cupons/novo');

    await fillValid();
    await type('value', '120');
    save();
    harness.detectChanges();

    expect(httpMock.match(apiUrl('/coupons')).length).toBe(0);
    expect(element().textContent).toContain('O percentual não pode passar de 100.');
  });

  it('accepts a fixed value above 100', async () => {
    await open('/admin/cupons/novo');

    await fillValid();
    await type('type', 'FIXED_VALUE', 'change');
    await type('value', '500.5');
    save();

    const post = httpMock.expectOne(apiUrl('/coupons'));

    expect(post.request.body.value).toBe(500.5);
    post.flush({ ...existing, id: 9 });
  });

  it('rejects an expiration before the start', async () => {
    await open('/admin/cupons/novo');

    await fillValid();
    await type('expirationDate', '2026-11-30');
    save();
    harness.detectChanges();

    expect(httpMock.match(apiUrl('/coupons')).length).toBe(0);
    expect(element().textContent).toContain('A validade não pode ser antes do início.');
  });

  it('rejects a code with invalid characters and a zero max usage', async () => {
    await open('/admin/cupons/novo');

    await fillValid();
    await type('code', 'a b');
    await type('maxUsage', '0');
    save();
    harness.detectChanges();

    expect(httpMock.match(apiUrl('/coupons')).length).toBe(0);
    expect(element().textContent).toContain('Use de 3 a 30 letras, números, hífen ou sublinhado.');
    expect(element().textContent).toContain('O limite de usos precisa ser maior que zero.');
  });

  it('shows the API message inline when saving fails', async () => {
    await open('/admin/cupons/novo');

    await fillValid();
    save();

    httpMock
      .expectOne(apiUrl('/coupons'))
      .flush([{ userMessage: 'Código já existe.' }], { status: 409, statusText: 'Conflict' });
    harness.detectChanges();

    expect(element().querySelector('[data-error]')!.textContent).toContain('Código já existe.');
  });

  it('loads the coupon and updates it with PUT', async () => {
    await openEditing();

    expect(element().querySelector<HTMLInputElement>('[name="code"]')!.value).toBe('NATAL10');
    expect(element().querySelector<HTMLInputElement>('[name="startDate"]')!.value).toBe(
      '2026-12-01',
    );

    await type('value', '15');
    save();

    const put = httpMock.expectOne(apiUrl('/coupons/4'));

    expect(put.request.method).toBe('PUT');
    expect(put.request.body.value).toBe(15);
    put.flush({ ...existing, value: 15 });
  });

  it('disables saving while loading and when the load fails', async () => {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/cupons/4');

    await vi.waitFor(() =>
      httpMock
        .expectOne(apiUrl('/coupons/4'))
        .flush([{ userMessage: 'Não encontrado.' }], { status: 404, statusText: 'Not Found' }),
    );
    await navigation;
    harness.detectChanges();

    expect(element().querySelector<HTMLButtonElement>('[data-save]')!.disabled).toBe(true);
  });

  it('deletes after a danger confirmation', async () => {
    await openEditing();
    const router = TestBed.inject(Router);

    element().querySelector<HTMLButtonElement>('[data-delete]')!.click();
    harness.detectChanges();
    await harness.fixture.whenStable();
    document
      .querySelector<HTMLButtonElement>('am-confirm-dialog button:not([data-cancel])')!
      .click();

    await vi.waitFor(() => {
      const request = httpMock.expectOne(apiUrl('/coupons/4'));

      expect(request.request.method).toBe('DELETE');
      request.flush(null);
    });
    await vi.waitFor(() => expect(router.url).toBe('/admin/cupons'));
  });

  it('hides delete without ROLE_REMOVE_COUPON', async () => {
    authorities.set(['ROLE_REGISTER_COUPON']);
    await openEditing();

    expect(element().querySelector('[data-delete]')).toBeNull();
  });
});
