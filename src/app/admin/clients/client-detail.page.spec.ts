import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiUrl } from '../../core/api/api-url';
import { AuthService } from '../../core/auth/auth.service';
import { ClientDetailPage } from './client-detail.page';

function client(status: string) {
  return {
    id: 7,
    name: 'Ana Souza',
    email: 'ana@exemplo.com',
    status,
    deactivatedAt: status === 'INACTIVE' ? '2026-05-10T12:00:00Z' : null,
    anonymizedAt: null,
    createdAt: '2026-03-05T12:00:00Z',
    updatedAt: '2026-03-05T12:00:00Z',
  };
}

function pageOf(content: unknown[], number = 0, totalPages = 1) {
  return { content, page: { size: 20, number, totalElements: content.length, totalPages } };
}

const HISTORY = [
  {
    id: 1,
    previousStatus: null,
    newStatus: 'ACTIVE',
    changedById: 1,
    changedByName: 'Bia',
    notes: 'Cadastro',
    updateTime: '2026-01-01T10:00:00Z',
  },
  {
    id: 2,
    previousStatus: 'ACTIVE',
    newStatus: 'BLOCKED',
    changedById: 2,
    changedByName: 'Caio',
    notes: 'Fraude',
    updateTime: '2026-02-01T10:00:00Z',
  },
];

describe('ClientDetailPage', () => {
  const authorities = signal<string[]>(['ROLE_BLOCK_CLIENT']);
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    authorities.set(['ROLE_BLOCK_CLIENT']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'admin/clientes/:id', component: ClientDetailPage }]),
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

  // responde às quatro chamadas de abertura da página
  function answerAll(status: string, history: unknown[] = HISTORY) {
    httpMock.expectOne(apiUrl('/clients/7')).flush(client(status));
    httpMock.expectOne(`${apiUrl('/clients/7/addresses')}?page=0&size=20`).flush(
      pageOf([
        {
          id: 1,
          street: 'Rua das Flores',
          number: '10',
          complement: null,
          neighborhood: 'Centro',
          city: 'Recife',
          state: 'PE',
          zipCode: '50000000',
          createdAt: '2026-01-01T00:00:00Z',
        },
      ]),
    );
    httpMock
      .expectOne(`${apiUrl('/clients/7/phones')}?page=0&size=20`)
      .flush(pageOf([{ id: 1, number: '81987654321', createdAt: '2026-01-01T00:00:00Z' }]));
    httpMock
      .expectOne(`${apiUrl('/clients/7/status-history')}?page=0&size=20`)
      .flush(pageOf(history));
  }

  async function load(status = 'ACTIVE') {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/clientes/7');

    await vi.waitFor(() => answerAll(status));
    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  function element(): HTMLElement {
    return harness.routeNativeElement as HTMLElement;
  }

  it('shows the data, addresses, phones and the history in the order the API sends', async () => {
    await load();

    const text = element().textContent;
    const items = element().querySelectorAll('[data-history] li');

    expect(text).toContain('Ana Souza');
    expect(text).toContain('ana@exemplo.com');
    expect(text).toContain('05/03/2026');
    expect(text).toContain('Rua das Flores');
    expect(text).toContain('81987654321');
    expect(items[0].textContent).toContain('por Bia');
    expect(items[1].textContent).toContain('por Caio');
    expect(items[1].textContent).toContain('Fraude');
  });

  it('loads the next page of each list on "Carregar mais"', async () => {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/clientes/7');

    await vi.waitFor(() => {
      httpMock.expectOne(apiUrl('/clients/7')).flush(client('ACTIVE'));
      httpMock
        .expectOne(`${apiUrl('/clients/7/addresses')}?page=0&size=20`)
        .flush(
          pageOf(
            [
              {
                id: 1,
                street: 'Rua A',
                number: '1',
                neighborhood: 'B',
                city: 'C',
                state: 'PE',
                zipCode: '1',
              },
            ],
            0,
            2,
          ),
        );
      httpMock
        .expectOne(`${apiUrl('/clients/7/phones')}?page=0&size=20`)
        .flush(pageOf([{ id: 1, number: '111' }], 0, 2));
      httpMock
        .expectOne(`${apiUrl('/clients/7/status-history')}?page=0&size=20`)
        .flush(pageOf(HISTORY, 0, 2));
    });
    await navigation;
    harness.detectChanges();

    element().querySelector<HTMLButtonElement>('[data-more="addresses"]')!.click();
    httpMock
      .expectOne(`${apiUrl('/clients/7/addresses')}?page=1&size=20`)
      .flush(
        pageOf(
          [
            {
              id: 2,
              street: 'Rua Nova',
              number: '2',
              neighborhood: 'B',
              city: 'C',
              state: 'PE',
              zipCode: '2',
            },
          ],
          1,
          2,
        ),
      );
    element().querySelector<HTMLButtonElement>('[data-more="phones"]')!.click();
    httpMock
      .expectOne(`${apiUrl('/clients/7/phones')}?page=1&size=20`)
      .flush(pageOf([{ id: 2, number: '222' }], 1, 2));
    element().querySelector<HTMLButtonElement>('[data-more="history"]')!.click();
    httpMock
      .expectOne(`${apiUrl('/clients/7/status-history')}?page=1&size=20`)
      .flush(pageOf([{ ...HISTORY[0], id: 3, notes: 'Antiga' }], 1, 2));
    harness.detectChanges();

    expect(element().textContent).toContain('Rua A');
    expect(element().textContent).toContain('Rua Nova');
    expect(element().textContent).toContain('222');
    expect(element().textContent).toContain('Antiga');
    expect(element().querySelector('[data-more]')).toBeNull();
  });

  it('links the orders of the client with clientId', async () => {
    await load();

    const link = element().querySelector<HTMLAnchorElement>('a[data-orders-link]')!;

    expect(link.textContent).toContain('Pedidos deste cliente');
    expect(link.getAttribute('href')).toBe('/admin/pedidos?clientId=7');
  });

  it('blocks an active client with notes, then reloads client and history', async () => {
    await load();

    const button = element().querySelector<HTMLButtonElement>('[data-action="status"]')!;

    expect(button.textContent).toContain('Bloquear cliente');
    button.click();
    TestBed.tick();

    const options = Array.from(document.querySelectorAll('am-status-dialog option')).map((option) =>
      option.textContent?.trim(),
    );

    expect(options).toEqual(['Bloqueado']);

    const textarea = document.querySelector<HTMLTextAreaElement>('am-status-dialog textarea')!;
    textarea.value = 'Fraude';
    textarea.dispatchEvent(new Event('input'));
    document.querySelector<HTMLButtonElement>('[data-submit]')!.click();

    const put = httpMock.expectOne(apiUrl('/clients/7/status'));

    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ status: 'BLOCKED', notes: 'Fraude' });
    put.flush(client('BLOCKED'));

    await vi.waitFor(() => {
      httpMock.expectOne(apiUrl('/clients/7')).flush(client('BLOCKED'));
      httpMock
        .expectOne(`${apiUrl('/clients/7/status-history')}?page=0&size=20`)
        .flush(pageOf(HISTORY));
    });
  });

  it('offers "Desbloquear cliente" with only ACTIVE for a blocked client', async () => {
    await load('BLOCKED');

    const button = element().querySelector<HTMLButtonElement>('[data-action="status"]')!;

    expect(button.textContent).toContain('Desbloquear cliente');
    button.click();
    TestBed.tick();

    const options = Array.from(document.querySelectorAll('am-status-dialog option')).map((option) =>
      option.textContent?.trim(),
    );

    expect(options).toEqual(['Ativo']);
  });

  it('shows the deactivation notice and no status button for an INACTIVE client', async () => {
    await load('INACTIVE');

    expect(element().textContent).toContain('Conta desativada pelo cliente.');
    expect(element().querySelector('[data-action="status"]')).toBeNull();
  });

  it('hides the status button without ROLE_BLOCK_CLIENT', async () => {
    authorities.set([]);
    await load();

    expect(element().querySelector('[data-action="status"]')).toBeNull();
  });
});
