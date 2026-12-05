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
import { CategoryFormPage } from './category-form.page';

const vehicleType = {
  id: 5,
  name: 'Moto',
  description: 'Duas rodas',
  group: 'VEHICLE_TYPE',
  displayOrder: 2,
};
const technology = {
  id: 6,
  name: 'Elétrico',
  description: null,
  group: 'TECHNOLOGY',
  displayOrder: 0,
};

describe('CategoryFormPage', () => {
  const authorities = signal<string[]>([]);
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    authorities.set(['ROLE_REGISTER_CATEGORY', 'ROLE_REMOVE_CATEGORY']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: 'admin/categorias/nova',
            component: CategoryFormPage,
            canDeactivate: [unsavedChangesGuard],
          },
          {
            path: 'admin/categorias/:id',
            component: CategoryFormPage,
            canDeactivate: [unsavedChangesGuard],
          },
          { path: 'admin/categorias', component: CategoryFormPage },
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
    const navigation = harness.navigateByUrl(url);

    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  async function openEditing(category: typeof vehicleType | typeof technology, template: string[]) {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(`/admin/categorias/${category.id}`);

    await vi.waitFor(() =>
      httpMock.expectOne(apiUrl(`/categories/${category.id}`)).flush(category),
    );

    if (category.group === 'VEHICLE_TYPE') {
      await vi.waitFor(() =>
        httpMock.expectOne(apiUrl(`/categories/${category.id}/spec-template`)).flush(template),
      );
    }

    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  async function type(name: string, value: string) {
    const input = element().querySelector<HTMLInputElement>(`[name="${name}"]`)!;

    input.value = value;
    input.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();
  }

  async function chooseGroup(group: string) {
    element().querySelector<HTMLInputElement>(`input[value="${group}"]`)!.click();
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  async function addLabel(label: string) {
    element().querySelector<HTMLButtonElement>('[data-add]')!.click();
    harness.detectChanges();
    await harness.fixture.whenStable();

    const inputs = element().querySelectorAll<HTMLInputElement>('[data-label]');
    const input = inputs[inputs.length - 1];

    input.value = label;
    input.dispatchEvent(new Event('input'));
  }

  const save = () => element().querySelector<HTMLButtonElement>('[data-save]')!.click();

  it('creates a vehicle type sending the template in order', async () => {
    await open('/admin/categorias/nova');
    const router = TestBed.inject(Router);
    const toast = TestBed.inject(ToastService);

    await type('name', 'Moto');
    await type('description', 'Duas rodas');
    await type('displayOrder', '2');
    await chooseGroup('VEHICLE_TYPE');
    await addLabel('Motor');
    await addLabel('Bateria');
    save();

    const post = httpMock.expectOne(apiUrl('/categories'));

    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({
      name: 'Moto',
      description: 'Duas rodas',
      group: 'VEHICLE_TYPE',
      displayOrder: 2,
      specTemplate: ['Motor', 'Bateria'],
    });
    post.flush({ ...vehicleType, id: 9 });

    await vi.waitFor(() => expect(router.url).toBe('/admin/categorias/9'));
    expect(toast.toasts().at(-1)?.message).toBe('Categoria salva.');

    httpMock.match(apiUrl('/categories/9')).forEach((request) => request.flush(vehicleType));
    httpMock.match(apiUrl('/categories/9/spec-template')).forEach((request) => request.flush([]));
  });

  it('hides the template for TECHNOLOGY and does not send it', async () => {
    await open('/admin/categorias/nova');

    await chooseGroup('VEHICLE_TYPE');
    expect(element().querySelector('[data-template]')).not.toBeNull();

    await addLabel('Motor');
    await chooseGroup('TECHNOLOGY');
    expect(element().querySelector('[data-template]')).toBeNull();

    await type('name', 'Elétrico');
    save();

    const post = httpMock.expectOne(apiUrl('/categories'));

    expect(post.request.body).toEqual({
      name: 'Elétrico',
      description: undefined,
      group: 'TECHNOLOGY',
      displayOrder: null,
    });
    expect('specTemplate' in post.request.body).toBe(false);
    post.flush({ ...technology, id: 9 });
  });

  it('does not send an invalid form', async () => {
    await open('/admin/categorias/nova');

    await type('name', 'A');
    save();
    harness.detectChanges();

    expect(httpMock.match(apiUrl('/categories')).length).toBe(0);
    expect(element().textContent).toContain('O nome precisa ter pelo menos 2 caracteres.');
    expect(element().textContent).toContain('Escolha o grupo.');
  });

  it('shows the API message inline on a 409', async () => {
    await open('/admin/categorias/nova');

    await type('name', 'Moto');
    await chooseGroup('TECHNOLOGY');
    save();

    httpMock
      .expectOne(apiUrl('/categories'))
      .flush([{ userMessage: 'Já existe uma categoria com esse nome.' }], {
        status: 409,
        statusText: 'Conflict',
      });
    harness.detectChanges();

    expect(element().querySelector('[data-error]')!.textContent).toContain(
      'Já existe uma categoria com esse nome.',
    );
    expect(element().querySelector<HTMLButtonElement>('[data-save]')!.disabled).toBe(false);
  });

  it('loads the template when editing a vehicle type and locks the group', async () => {
    await openEditing(vehicleType, ['Motor', 'Bateria']);

    const labels = [...element().querySelectorAll<HTMLInputElement>('[data-label]')];

    expect(labels.map((input) => input.value)).toEqual(['Motor', 'Bateria']);
    expect(element().querySelector<HTMLInputElement>('input[value="VEHICLE_TYPE"]')!.disabled).toBe(
      true,
    );
    expect(element().querySelector<HTMLInputElement>('[name="name"]')!.value).toBe('Moto');
  });

  it('does not request the template when editing a technology', async () => {
    await openEditing(technology, []);

    expect(element().querySelector('[data-template]')).toBeNull();
    httpMock.expectNone(apiUrl('/categories/6/spec-template'));
  });

  it('updates with PUT keeping the locked group', async () => {
    await openEditing(vehicleType, ['Motor']);

    await type('name', 'Moto elétrica');
    save();

    const put = httpMock.expectOne(apiUrl('/categories/5'));

    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({
      name: 'Moto elétrica',
      description: 'Duas rodas',
      group: 'VEHICLE_TYPE',
      displayOrder: 2,
      specTemplate: ['Motor'],
    });
    put.flush(vehicleType);
  });

  it('deletes after confirmation and shows the API message when the category is in use', async () => {
    await openEditing(vehicleType, []);

    element().querySelector<HTMLButtonElement>('[data-delete]')!.click();
    await vi.waitFor(() => expect(document.querySelector('am-confirm-dialog')).not.toBeNull());
    document.querySelector<HTMLButtonElement>('[data-confirm]')!.click();

    await vi.waitFor(() => {
      const request = httpMock.expectOne(apiUrl('/categories/5'));

      expect(request.request.method).toBe('DELETE');
      request.flush([{ userMessage: 'A categoria está em uso.' }], {
        status: 409,
        statusText: 'Conflict',
      });
    });
    harness.detectChanges();

    expect(element().querySelector('[data-error]')!.textContent).toContain(
      'A categoria está em uso.',
    );
  });

  it('hides the delete button without ROLE_REMOVE_CATEGORY', async () => {
    authorities.set(['ROLE_REGISTER_CATEGORY']);
    await openEditing(technology, []);

    expect(element().querySelector('[data-delete]')).toBeNull();
  });

  it('keeps save disabled while the category and template are loading', async () => {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/categorias/5');

    await vi.waitFor(() => httpMock.expectOne(apiUrl('/categories/5')).flush(vehicleType));
    await vi.waitFor(() =>
      expect(httpMock.match(apiUrl('/categories/5/spec-template')).length).toBe(0),
    );
    harness.detectChanges();

    const button = () => element().querySelector<HTMLButtonElement>('[data-save]')!;

    expect(button().disabled).toBe(true);
    button().click();
    expect(httpMock.match(apiUrl('/categories/5')).length).toBe(0);

    await navigation;
  });

  it('keeps save disabled after a failed load', async () => {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/categorias/5');

    await vi.waitFor(() => httpMock.expectOne(apiUrl('/categories/5')).flush(vehicleType));
    await vi.waitFor(() =>
      httpMock
        .expectOne(apiUrl('/categories/5/spec-template'))
        .flush(null, { status: 500, statusText: 'Server Error' }),
    );
    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();

    expect(element().querySelector<HTMLButtonElement>('[data-save]')!.disabled).toBe(true);
  });

  it('flags unsaved changes', async () => {
    await open('/admin/categorias/nova');

    expect(harness.routeDebugElement!.componentInstance.hasUnsavedChanges()).toBe(false);

    await type('name', 'Moto');

    expect(harness.routeDebugElement!.componentInstance.hasUnsavedChanges()).toBe(true);
  });
});
