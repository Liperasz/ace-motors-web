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
import { ProductFormPage } from './product-form.page';

const categories = [
  { id: 1, name: 'Moto', description: null, group: 'VEHICLE_TYPE', displayOrder: 1 },
  { id: 3, name: 'Bicicleta', description: null, group: 'VEHICLE_TYPE', displayOrder: 2 },
  { id: 2, name: 'Elétrico', description: null, group: 'TECHNOLOGY', displayOrder: 1 },
  { id: 4, name: 'Turbo', description: null, group: 'TECHNOLOGY', displayOrder: 2 },
];

// a API devolve as categorias numa página só
const categoryPage = {
  content: categories,
  page: { size: 2000, number: 0, totalElements: categories.length, totalPages: 1 },
};

const existing = {
  id: 7,
  name: 'Aurora',
  description: 'Curta',
  longDescription: 'Longa',
  price: 1500.5,
  status: 'ACTIVE',
  stockQuantity: 4,
  images: [],
  specs: [{ label: 'Motor', value: '1000 W' }],
  categories: [categories[0], categories[2]],
};

describe('ProductFormPage', () => {
  const authorities = signal<string[]>([]);
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    authorities.set(['ROLE_REGISTER_PRODUCT', 'ROLE_REMOVE_PRODUCT']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: 'admin/produtos/novo',
            component: ProductFormPage,
            canDeactivate: [unsavedChangesGuard],
          },
          {
            path: 'admin/produtos/:id',
            component: ProductFormPage,
            canDeactivate: [unsavedChangesGuard],
          },
          { path: 'admin/produtos', component: ProductFormPage },
          { path: 'pagina-nao-encontrada', component: ProductFormPage },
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

  async function open(url: string, product?: unknown) {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(url);

    await vi.waitFor(() => {
      const request = httpMock.match((req) => req.url === apiUrl('/categories'));

      expect(request.length).toBeGreaterThan(0);
      request.forEach((item) => item.flush(categoryPage));
    });

    if (product) {
      await vi.waitFor(() => {
        httpMock.expectOne(apiUrl(`/products/${(product as { id: number }).id}`)).flush(product);
      });
    }

    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  function element(): HTMLElement {
    return harness.routeNativeElement as HTMLElement;
  }

  async function type(name: string, value: string) {
    const input = element().querySelector<HTMLInputElement>(`[name="${name}"]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();
  }

  async function chooseType(id: number) {
    const select = element().querySelector<HTMLSelectElement>('select[name="type"]')!;
    select.value = String(id);
    select.dispatchEvent(new Event('change'));
    await harness.fixture.whenStable();
  }

  async function fillValid() {
    await type('name', 'Aurora');
    await type('price', '1500.5');
    await chooseType(1);
  }

  function save() {
    element().querySelector<HTMLButtonElement>('[data-save]')!.click();
  }

  it('treats a non-numeric or zero id as not found instead of create mode', async () => {
    harness = await RouterTestingHarness.create();

    for (const id of ['abc', '0']) {
      await harness.navigateByUrl(`/admin/produtos/${id}`);
      await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/pagina-nao-encontrada'));

      httpMock.expectNone((request) => request.method === 'POST');
    }
  });

  it('keeps save disabled while the product is loading', async () => {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/produtos/7');

    await vi.waitFor(() => {
      const request = httpMock.match((req) => req.url === apiUrl('/categories'));

      expect(request.length).toBeGreaterThan(0);
      request.forEach((item) => item.flush(categoryPage));
    });
    await vi.waitFor(() => expect(httpMock.match(apiUrl('/products/7')).length).toBe(1));
    harness.detectChanges();

    expect(element().querySelector<HTMLButtonElement>('[data-save]')!.disabled).toBe(true);
    void navigation;
  });

  it('keeps save disabled after a failed load', async () => {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/produtos/7');

    await vi.waitFor(() => {
      const request = httpMock.match((req) => req.url === apiUrl('/categories'));

      expect(request.length).toBeGreaterThan(0);
      request.forEach((item) => item.flush(categoryPage));
    });
    await vi.waitFor(() =>
      httpMock
        .expectOne(apiUrl('/products/7'))
        .flush(null, { status: 500, statusText: 'Server Error' }),
    );
    await navigation;
    harness.detectChanges();

    expect(element().querySelector<HTMLButtonElement>('[data-save]')!.disabled).toBe(true);
  });

  it('does not show the gallery when creating', async () => {
    await open('/admin/produtos/novo');

    expect(element().querySelector('am-gallery-manager')).toBeNull();
  });

  it('shows the gallery with the loaded images when editing', async () => {
    const image = { id: 9, url: '/files/a.webp', altText: null, position: 1 };

    await open('/admin/produtos/7', { ...existing, images: [image] });

    expect(element().querySelectorAll('am-gallery-manager [data-image]').length).toBe(1);
  });

  it('creates with exactly the ProductRequest fields, type plus technologies and specs in order', async () => {
    await open('/admin/produtos/novo');
    const router = TestBed.inject(Router);
    const toast = TestBed.inject(ToastService);

    await fillValid();
    await type('description', 'Curta');
    await type('stockQuantity', '5');

    element().querySelector<HTMLInputElement>('[data-technology="2"]')!.click();
    element().querySelector<HTMLInputElement>('[data-technology="4"]')!.click();

    const add = () => element().querySelector<HTMLButtonElement>('[data-add]')!.click();
    add();
    add();
    await harness.fixture.whenStable();

    const labels = element().querySelectorAll<HTMLInputElement>('[data-label]');
    const values = element().querySelectorAll<HTMLInputElement>('[data-value]');
    [
      ['Motor', '1000 W'],
      ['Bateria', '48 V'],
    ].forEach(([label, value], index) => {
      labels[index].value = label;
      labels[index].dispatchEvent(new Event('input'));
      values[index].value = value;
      values[index].dispatchEvent(new Event('input'));
    });

    save();

    const post = httpMock.expectOne(apiUrl('/products'));

    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({
      name: 'Aurora',
      description: 'Curta',
      longDescription: undefined,
      price: 1500.5,
      categoryIds: [1, 2, 4],
      stockQuantity: 5,
      specs: [
        { label: 'Motor', value: '1000 W' },
        { label: 'Bateria', value: '48 V' },
      ],
    });
    post.flush({ ...existing, id: 9 });

    await vi.waitFor(() => expect(router.url).toBe('/admin/produtos/9'));
    expect(toast.toasts().at(-1)?.message).toBe('Produto salvo.');

    // a fixture nova da rota de edição pede o produto de novo
    httpMock
      .match(apiUrl('/products/9'))
      .forEach((request) => request.flush({ ...existing, id: 9 }));
  });

  it('fills the labels from the template when the sheet is empty', async () => {
    await open('/admin/produtos/novo');

    await chooseType(1);

    httpMock.expectOne(apiUrl('/categories/1/spec-template')).flush(['Motor', 'Bateria']);
    await harness.fixture.whenStable();
    harness.detectChanges();

    const labels = Array.from(element().querySelectorAll<HTMLInputElement>('[data-label]')).map(
      (input) => input.value,
    );
    const values = Array.from(element().querySelectorAll<HTMLInputElement>('[data-value]')).map(
      (input) => input.value,
    );

    expect(labels).toEqual(['Motor', 'Bateria']);
    expect(values).toEqual(['', '']);
  });

  it('asks before replacing a sheet that already has rows and keeps them on no', async () => {
    await open('/admin/produtos/novo');

    element().querySelector<HTMLButtonElement>('[data-add]')!.click();
    await harness.fixture.whenStable();
    await type('name', 'x');
    const label = element().querySelector<HTMLInputElement>('[data-label]')!;
    label.value = 'Peso';
    label.dispatchEvent(new Event('input'));

    await chooseType(3);
    TestBed.tick();

    expect(document.querySelector('am-confirm-dialog')?.textContent).toContain(
      'Trocar a ficha pelo modelo de Bicicleta?',
    );

    document.querySelector<HTMLButtonElement>('[data-cancel]')!.click();
    await harness.fixture.whenStable();

    httpMock.expectNone(apiUrl('/categories/3/spec-template'));
    expect(element().querySelector<HTMLInputElement>('[data-label]')!.value).toBe('Peso');
  });

  it('replaces the rows with the template when the user accepts', async () => {
    await open('/admin/produtos/novo');

    element().querySelector<HTMLButtonElement>('[data-add]')!.click();
    await harness.fixture.whenStable();
    const label = element().querySelector<HTMLInputElement>('[data-label]')!;
    label.value = 'Peso';
    label.dispatchEvent(new Event('input'));

    await chooseType(3);
    TestBed.tick();
    document.querySelector<HTMLButtonElement>('[data-confirm]')!.click();

    await vi.waitFor(() => {
      httpMock.expectOne(apiUrl('/categories/3/spec-template')).flush(['Quadro']);
    });
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(element().querySelector<HTMLInputElement>('[data-label]')!.value).toBe('Quadro');
    expect(element().querySelectorAll('[data-row]').length).toBe(1);
  });

  it('does not send a price of 0', async () => {
    await open('/admin/produtos/novo');

    await fillValid();
    await type('price', '0');
    save();
    await harness.fixture.whenStable();

    httpMock.expectNone(apiUrl('/products'));
    expect(element().textContent).toContain('O preço precisa ser maior que zero.');
  });

  it('asks before leaving with unsaved changes and stays on no', async () => {
    await open('/admin/produtos/novo');
    const router = TestBed.inject(Router);

    await type('name', 'Aurora');

    const leaving = router.navigateByUrl('/admin/produtos');
    await vi.waitFor(() => expect(document.querySelector('am-confirm-dialog')).not.toBeNull());

    document.querySelector<HTMLButtonElement>('[data-cancel]')!.click();

    expect(await leaving).toBe(false);
    expect(router.url).toBe('/admin/produtos/novo');
  });

  it('leaves without asking when the form is untouched', async () => {
    await open('/admin/produtos/novo');
    const router = TestBed.inject(Router);

    expect(await router.navigateByUrl('/admin/produtos')).toBe(true);
  });

  it('loads a product without calling the template, saves with PUT and stays pristine', async () => {
    await open('/admin/produtos/7', existing);

    expect(element().querySelector<HTMLInputElement>('[name="name"]')!.value).toBe('Aurora');
    expect(element().querySelector<HTMLSelectElement>('select[name="type"]')!.value).toBe('1');
    expect(element().querySelector<HTMLInputElement>('[data-technology="2"]')!.checked).toBe(true);
    expect(element().querySelector<HTMLInputElement>('[data-label]')!.value).toBe('Motor');
    expect(element().querySelector('a[href="/admin/avaliacoes?productId=7"]')).not.toBeNull();
    httpMock.expectNone(apiUrl('/categories/1/spec-template'));

    await type('name', 'Aurora X');
    save();

    const put = httpMock.expectOne(apiUrl('/products/7'));

    expect(put.request.method).toBe('PUT');
    expect(put.request.body.categoryIds).toEqual([1, 2]);
    put.flush({ ...existing, name: 'Aurora X' });
    await harness.fixture.whenStable();

    const router = TestBed.inject(Router);

    expect(await router.navigateByUrl('/admin/produtos')).toBe(true);
  });

  it('hides the delete button without the remove permission', async () => {
    authorities.set(['ROLE_REGISTER_PRODUCT']);
    await open('/admin/produtos/7', existing);

    expect(element().querySelector('[data-delete]')).toBeNull();
  });

  it('deletes after a danger confirmation and goes back to the list', async () => {
    await open('/admin/produtos/7', existing);
    const router = TestBed.inject(Router);

    element().querySelector<HTMLButtonElement>('[data-delete]')!.click();
    await vi.waitFor(() => expect(document.querySelector('[data-confirm]')).not.toBeNull());
    TestBed.tick();

    expect(document.querySelector('[data-confirm]')!.classList).toContain('button--danger');
    document.querySelector<HTMLButtonElement>('[data-confirm]')!.click();

    await vi.waitFor(() => httpMock.expectOne(apiUrl('/products/7')).flush(null));
    await vi.waitFor(() => expect(router.url).toBe('/admin/produtos'));
  });
});
