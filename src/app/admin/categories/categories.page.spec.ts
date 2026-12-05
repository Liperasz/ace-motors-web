import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiUrl } from '../../core/api/api-url';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../core/toast/toast.service';
import { CategoriesPage } from './categories.page';

const categories = [
  { id: 2, name: 'Scooter', description: null, group: 'VEHICLE_TYPE', displayOrder: 2 },
  { id: 1, name: 'Moto', description: 'Duas rodas', group: 'VEHICLE_TYPE', displayOrder: 1 },
  { id: 3, name: 'Elétrico', description: null, group: 'TECHNOLOGY', displayOrder: 1 },
];

function pageOf(content: unknown[], number = 0, totalPages = 1) {
  return { content, page: { size: 20, number, totalElements: content.length, totalPages } };
}

describe('CategoriesPage', () => {
  const authorities = signal<string[]>([]);
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    authorities.set(['ROLE_REGISTER_CATEGORY', 'ROLE_REMOVE_CATEGORY']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'admin/categorias', component: CategoriesPage }]),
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

  async function open(totalPages = 1) {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/categorias');

    await vi.waitFor(() => {
      const requests = httpMock.match(
        `${apiUrl('/categories')}?sort=group,displayOrder&page=0&size=20`,
      );

      expect(requests.length).toBeGreaterThan(0);
      requests.forEach((request) => request.flush(pageOf(categories, 0, totalPages)));
    });

    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  const element = () => harness.routeNativeElement as HTMLElement;

  function names(table: string): string[] {
    return [...element().querySelectorAll(`[data-table="${table}"] tbody tr`)].map((row) =>
      row.querySelector('td')!.textContent!.trim(),
    );
  }

  it('requests the next page when the paginator moves on', async () => {
    await open(2);

    const next = Array.from(element().querySelectorAll('am-paginator button')).find((button) =>
      button.textContent?.includes('Próxima'),
    ) as HTMLButtonElement;

    next.click();

    await vi.waitFor(() => {
      const requests = httpMock.match(
        `${apiUrl('/categories')}?sort=group,displayOrder&page=1&size=20`,
      );

      expect(requests.length).toBeGreaterThan(0);
      requests.forEach((request) => request.flush(pageOf([], 1, 2)));
    });
  });

  it('splits the categories into two tables in the order sent by the API', async () => {
    await open();

    expect(names('types')).toEqual(['Scooter', 'Moto']);
    expect(names('technologies')).toEqual(['Elétrico']);
  });

  it('shows the new button and row actions with permission', async () => {
    await open();

    expect(element().textContent).toContain('Nova categoria');
    expect(element().querySelectorAll('[data-action="edit"]').length).toBe(3);
    expect(element().querySelectorAll('[data-action="delete"]').length).toBe(3);
  });

  it('hides the change buttons without permission', async () => {
    authorities.set([]);
    await open();

    expect(element().textContent).not.toContain('Nova categoria');
    expect(element().querySelector('[data-action="edit"]')).toBeNull();
    expect(element().querySelector('[data-action="delete"]')).toBeNull();
  });

  it('deletes after the danger confirmation and reloads', async () => {
    await open();
    const toast = TestBed.inject(ToastService);

    element().querySelector<HTMLButtonElement>('[data-action="delete"]')!.click();

    await vi.waitFor(() => expect(document.querySelector('am-confirm-dialog')).not.toBeNull());
    document.querySelector<HTMLButtonElement>('[data-confirm]')!.click();

    await vi.waitFor(() => {
      const request = httpMock.expectOne(apiUrl('/categories/2'));

      expect(request.request.method).toBe('DELETE');
      request.flush(null);
    });

    await vi.waitFor(() => {
      httpMock
        .match(`${apiUrl('/categories')}?sort=group,displayOrder&page=0&size=20`)
        .forEach((request) => request.flush(pageOf(categories)));
      expect(toast.toasts().at(-1)?.message).toBe('Categoria excluída.');
    });
  });
});
