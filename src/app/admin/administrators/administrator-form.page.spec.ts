import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiUrl } from '../../core/api/api-url';
import { ToastService } from '../../core/toast/toast.service';
import { unsavedChangesGuard } from '../shared/unsaved-changes.guard';
import { AdministratorFormPage } from './administrator-form.page';

const existing = {
  id: 4,
  name: 'Maria',
  email: 'maria@ace.com',
  status: 'ACTIVE',
  superAdmin: false,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
};

describe('AdministratorFormPage', () => {
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: 'admin/administradores/novo',
            component: AdministratorFormPage,
            canDeactivate: [unsavedChangesGuard],
          },
          {
            path: 'admin/administradores/:id',
            component: AdministratorFormPage,
            canDeactivate: [unsavedChangesGuard],
          },
          { path: 'admin/administradores', component: AdministratorFormPage },
        ]),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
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
    const navigation = harness.navigateByUrl('/admin/administradores/4');

    await vi.waitFor(() => httpMock.expectOne(apiUrl('/administrators/4')).flush(existing));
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

  const save = () => element().querySelector<HTMLButtonElement>('[data-save]')!.click();

  it('creates sending name, email, password and superAdmin', async () => {
    await open('/admin/administradores/novo');
    const router = TestBed.inject(Router);
    const toast = TestBed.inject(ToastService);

    await type('name', 'Maria');
    await type('email', 'maria@ace.com');
    await type('password', 'senha-forte-1');
    element().querySelector<HTMLInputElement>('[name="superAdmin"]')!.click();
    save();

    const post = httpMock.expectOne(apiUrl('/administrators'));

    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({
      name: 'Maria',
      email: 'maria@ace.com',
      password: 'senha-forte-1',
      superAdmin: true,
    });
    post.flush({ ...existing, id: 9 });

    await vi.waitFor(() => expect(router.url).toBe('/admin/administradores/9'));
    expect(toast.toasts().at(-1)?.message).toBe('Administrador salvo.');

    httpMock.match(apiUrl('/administrators/9')).forEach((request) => request.flush(existing));
  });

  it('rejects a short password and an invalid email', async () => {
    await open('/admin/administradores/novo');

    await type('name', 'Maria');
    await type('email', 'invalido');
    await type('password', 'curta');
    save();
    harness.detectChanges();

    expect(httpMock.match(apiUrl('/administrators')).length).toBe(0);
    expect(element().textContent).toContain('A senha precisa ter pelo menos 8 caracteres.');
    expect(element().textContent).toContain('Informe um e-mail válido.');
  });

  it('shows the API message inline when saving fails', async () => {
    await open('/admin/administradores/novo');

    await type('name', 'Maria');
    await type('email', 'maria@ace.com');
    await type('password', 'senha-forte-1');
    save();

    httpMock
      .expectOne(apiUrl('/administrators'))
      .flush([{ userMessage: 'E-mail já existe.' }], { status: 409, statusText: 'Conflict' });
    harness.detectChanges();

    expect(element().querySelector('[data-error]')!.textContent).toContain('E-mail já existe.');
  });

  it('loads the administrator, has no password field and updates without a password', async () => {
    await openEditing();

    expect(element().querySelector('[name="password"]')).toBeNull();
    expect(element().querySelector<HTMLInputElement>('[name="name"]')!.value).toBe('Maria');

    await type('name', 'Maria Souza');
    save();

    const put = httpMock.expectOne(apiUrl('/administrators/4'));

    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({
      name: 'Maria Souza',
      email: 'maria@ace.com',
      superAdmin: false,
    });
    put.flush({ ...existing, name: 'Maria Souza' });
  });

  it('disables saving when the load fails', async () => {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/administradores/4');

    await vi.waitFor(() =>
      httpMock
        .expectOne(apiUrl('/administrators/4'))
        .flush([{ userMessage: 'Não encontrado.' }], { status: 404, statusText: 'Not Found' }),
    );
    await navigation;
    harness.detectChanges();

    expect(element().querySelector<HTMLButtonElement>('[data-save]')!.disabled).toBe(true);
  });

  it('reports unsaved changes until saved', async () => {
    await openEditing();
    const page = harness.routeDebugElement!.componentInstance as AdministratorFormPage;

    expect(page.hasUnsavedChanges()).toBe(false);

    await type('name', 'Outro');

    expect(page.hasUnsavedChanges()).toBe(true);
  });
});
