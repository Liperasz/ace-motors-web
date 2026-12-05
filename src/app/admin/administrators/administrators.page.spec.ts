import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiUrl } from '../../core/api/api-url';
import { AuthService } from '../../core/auth/auth.service';
import { AdministratorsPage } from './administrators.page';

function administrator(id: number, overrides: Record<string, unknown> = {}) {
  return {
    id,
    name: `Admin ${id}`,
    email: `admin${id}@ace.com`,
    status: 'ACTIVE',
    superAdmin: false,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

function pageOf(content: unknown[]) {
  return { content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 } };
}

describe('AdministratorsPage', () => {
  const authorities = signal<string[]>([]);
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    authorities.set([
      'ROLE_SEARCH_ADMINISTRATOR',
      'ROLE_SUPER_ADMINISTRATOR',
      'ROLE_REGISTER_ADMINISTRATOR',
      'ROLE_REMOVE_ADMINISTRATOR',
    ]);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'admin/administradores', component: AdministratorsPage }]),
        {
          provide: AuthService,
          useValue: {
            profile: signal({ id: 1 }),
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

  const rows = [
    administrator(1, { superAdmin: true }),
    administrator(2),
    administrator(3, { status: 'INACTIVE' }),
  ];

  async function load(content: unknown[] = rows) {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/administradores');

    await vi.waitFor(() =>
      httpMock.expectOne((r) => r.url === apiUrl('/administrators')).flush(pageOf(content)),
    );
    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  const element = () => harness.routeNativeElement as HTMLElement;
  const rowAt = (index: number) => element().querySelectorAll('tbody tr')[index];

  async function confirmDialog() {
    harness.detectChanges();
    await harness.fixture.whenStable();
    document
      .querySelector<HTMLButtonElement>('am-confirm-dialog button:not([data-cancel])')!
      .click();
  }

  it('renders name, email, profile and status labels', async () => {
    await load();

    expect(rowAt(0).textContent).toContain('Admin 1');
    expect(rowAt(0).textContent).toContain('admin1@ace.com');
    expect(rowAt(0).textContent).toContain('Super administrador');
    expect(rowAt(1).textContent).toContain('Ativo');
    expect(rowAt(2).textContent).toContain('Desativado');
  });

  it('hides every write control for an admin without super and register/remove roles', async () => {
    authorities.set(['ROLE_SEARCH_ADMINISTRATOR']);
    await load();

    expect(element().querySelector('[data-new]')).toBeNull();
    expect(element().querySelector('[data-edit]')).toBeNull();
    expect(element().querySelector('[data-deactivate]')).toBeNull();
    expect(element().querySelector('[data-reactivate]')).toBeNull();
  });

  it('needs the super role together with the register role to write', async () => {
    authorities.set(['ROLE_SEARCH_ADMINISTRATOR', 'ROLE_REGISTER_ADMINISTRATOR']);
    await load();

    expect(element().querySelector('[data-new]')).toBeNull();
    expect(element().querySelector('[data-edit]')).toBeNull();
  });

  it('shows create, edit and reactivate with super plus register roles', async () => {
    authorities.set([
      'ROLE_SEARCH_ADMINISTRATOR',
      'ROLE_SUPER_ADMINISTRATOR',
      'ROLE_REGISTER_ADMINISTRATOR',
    ]);
    await load();

    expect(element().querySelector('[data-new]')).not.toBeNull();
    expect(rowAt(1).querySelector('[data-edit]')).not.toBeNull();
    expect(rowAt(2).querySelector('[data-reactivate]')).not.toBeNull();
    expect(element().querySelector('[data-deactivate]')).toBeNull();
  });

  it('opens the form on row click', async () => {
    await load();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    (rowAt(1) as HTMLElement).click();

    expect(navigate).toHaveBeenCalledWith(['/admin/administradores', 2]);
  });

  it('hides Desativar on the own row and for inactive ones', async () => {
    await load();

    expect(rowAt(0).querySelector('[data-deactivate]')).toBeNull();
    expect(rowAt(1).querySelector('[data-deactivate]')).not.toBeNull();
    expect(rowAt(2).querySelector('[data-deactivate]')).toBeNull();
  });

  it('deactivates after a danger confirmation and reloads the list', async () => {
    await load();

    rowAt(1).querySelector<HTMLButtonElement>('[data-deactivate]')!.click();
    await confirmDialog();

    await vi.waitFor(() => {
      const request = httpMock.expectOne(apiUrl('/administrators/2'));

      expect(request.request.method).toBe('DELETE');
      request.flush(null);
    });
    await vi.waitFor(() =>
      httpMock.expectOne((r) => r.url === apiUrl('/administrators')).flush(pageOf(rows)),
    );
  });

  it('goes back one page when deactivating empties the current one', async () => {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/administradores?page=1');
    const emptyPage = {
      content: [],
      page: { size: 20, number: 1, totalElements: 20, totalPages: 1 },
    };

    await vi.waitFor(() =>
      httpMock
        .expectOne((r) => r.url === apiUrl('/administrators'))
        .flush({ ...emptyPage, content: [administrator(2)] }),
    );
    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();

    rowAt(0).querySelector<HTMLButtonElement>('[data-deactivate]')!.click();
    await confirmDialog();
    await vi.waitFor(() => httpMock.expectOne(apiUrl('/administrators/2')).flush(null));
    await vi.waitFor(() =>
      httpMock.expectOne((r) => r.url === apiUrl('/administrators')).flush(emptyPage),
    );
    await vi.waitFor(() => {
      const request = httpMock.expectOne((r) => r.url === apiUrl('/administrators'));

      expect(request.request.params.get('page')).toBe('0');
      request.flush(pageOf(rows));
    });
  });

  it('does not deactivate when the confirmation is cancelled', async () => {
    await load();

    rowAt(1).querySelector<HTMLButtonElement>('[data-deactivate]')!.click();
    harness.detectChanges();
    await harness.fixture.whenStable();
    document.querySelector<HTMLButtonElement>('am-confirm-dialog [data-cancel]')!.click();
    await harness.fixture.whenStable();

    httpMock.expectNone(apiUrl('/administrators/2'));
  });

  it('reactivates, disables the row button in flight and reloads', async () => {
    await load();
    const button = rowAt(2).querySelector<HTMLButtonElement>('[data-reactivate]')!;

    button.click();
    harness.detectChanges();

    expect(button.disabled).toBe(true);

    const post = httpMock.expectOne(apiUrl('/administrators/3/reactivate'));

    expect(post.request.method).toBe('POST');
    post.flush(administrator(3));

    await vi.waitFor(() =>
      httpMock.expectOne((r) => r.url === apiUrl('/administrators')).flush(pageOf(rows)),
    );
  });

  it('shows the API message and re-enables the button when an action fails', async () => {
    await load();
    const button = rowAt(2).querySelector<HTMLButtonElement>('[data-reactivate]')!;

    button.click();
    httpMock
      .expectOne(apiUrl('/administrators/3/reactivate'))
      .flush([{ userMessage: 'Não foi possível.' }], { status: 400, statusText: 'Bad Request' });
    harness.detectChanges();

    expect(element().querySelector('[role="alert"]')!.textContent).toContain('Não foi possível.');
    expect(button.disabled).toBe(false);
  });
});
