import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiUrl } from '../../core/api/api-url';
import { AuthService } from '../../core/auth/auth.service';
import { OrderDetailPage } from './order-detail.page';

function order(status: string) {
  return {
    id: 9,
    clientId: 7,
    clientName: 'Ana Souza',
    status,
    couponCode: 'ACE10',
    subtotal: 1000,
    discount: 100,
    total: 900,
    deliveryAddress: 'Rua das Flores, 10 - Recife/PE',
    items: [
      {
        id: 1,
        productId: 3,
        productName: 'Capacete Ace',
        quantity: 2,
        unitPrice: 500,
        subtotal: 1000,
        reviewId: null,
      },
    ],
    createdAt: '2026-03-05T12:00:00Z',
    updatedAt: '2026-03-05T12:00:00Z',
  };
}

function payment(status: string, method = 'PIX') {
  return {
    id: 4,
    orderId: 9,
    method,
    status,
    amount: 900,
    transactionCode: method === 'PIX' ? 'PIX-ABC123' : null,
    savedPaymentMethodId: null,
    createdAt: '2026-03-05T12:05:00Z',
    updatedAt: '2026-03-05T12:05:00Z',
  };
}

function pageOf(content: unknown[]) {
  return { content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 } };
}

// a API devolve o mais recente primeiro
const HISTORY = [
  {
    id: 2,
    previousStatus: 'AWAITING_PAYMENT',
    newStatus: 'PAID',
    changedById: 2,
    changedByName: 'Caio',
    notes: 'PIX conferido',
    updateTime: '2026-03-05T13:00:00Z',
  },
  {
    id: 1,
    previousStatus: null,
    newStatus: 'AWAITING_PAYMENT',
    changedById: null,
    changedByName: null,
    notes: null,
    updateTime: '2026-03-05T12:00:00Z',
  },
];

describe('OrderDetailPage', () => {
  const authorities = signal<string[]>([]);
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    authorities.set(['ROLE_UPDATE_ORDER_STATUS', 'ROLE_SEARCH_PAYMENT']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'admin/pedidos/:id', component: OrderDetailPage }]),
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

  function answerAll(status: string, payments: unknown[] = [payment('PENDING')]) {
    httpMock.expectOne(apiUrl('/orders/9')).flush(order(status));
    httpMock
      .expectOne(`${apiUrl('/orders/9/status-history')}?page=0&size=20`)
      .flush(pageOf(HISTORY));

    if (authorities().includes('ROLE_SEARCH_PAYMENT')) {
      httpMock.expectOne(`${apiUrl('/orders/9/payments')}?page=0&size=20`).flush(pageOf(payments));
    }
  }

  async function load(status = 'AWAITING_PAYMENT', payments?: unknown[]) {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/pedidos/9');

    await vi.waitFor(() => answerAll(status, payments));
    await navigation;
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  function element(): HTMLElement {
    return harness.routeNativeElement as HTMLElement;
  }

  function dialogOptions(): (string | undefined)[] {
    return Array.from(document.querySelectorAll('am-status-dialog option')).map((option) =>
      option.textContent?.trim(),
    );
  }

  it('shows items, totals, coupon, address, client link, deadline and history', async () => {
    await load();

    const text = element().textContent;
    const link = element().querySelector<HTMLAnchorElement>('a[data-client-link]')!;
    const history = element().querySelectorAll('[data-history] li');

    expect(text).toContain('Capacete Ace');
    expect(text).toContain('R$900');
    expect(text).toContain('ACE10');
    expect(text).toContain('Rua das Flores');
    expect(link.getAttribute('href')).toBe('/admin/clientes/7');
    expect(text).toContain('Prazo para pagar');
    expect(history[0].textContent).toContain('por Caio');
    expect(history[0].textContent).toContain('PIX conferido');
  });

  it('lists the payments with label, amount and the PIX transaction code', async () => {
    await load();

    const text = element().querySelector('[data-payments]')!.textContent;

    expect(text).toContain('PIX');
    expect(text).toContain('Pendente');
    expect(text).toContain('R$900');
    expect(text).toContain('PIX-ABC123');
  });

  it('does not load or show payments without ROLE_SEARCH_PAYMENT', async () => {
    authorities.set(['ROLE_UPDATE_ORDER_STATUS']);
    await load();

    expect(element().querySelector('[data-payments]')).toBeNull();
    httpMock.expectNone((r) => r.url === apiUrl('/orders/9/payments'));
  });

  it('offers exactly Entregue and Cancelado for a SHIPPED order', async () => {
    await load('SHIPPED', []);

    element().querySelector<HTMLButtonElement>('[data-action="status"]')!.click();
    TestBed.tick();

    expect(dialogOptions()).toEqual(['Entregue', 'Cancelado']);
  });

  it('shows no "Alterar status" for a DELIVERED order', async () => {
    await load('DELIVERED', []);

    expect(element().querySelector('[data-action="status"]')).toBeNull();
  });

  it('hides "Alterar status" without ROLE_UPDATE_ORDER_STATUS', async () => {
    authorities.set(['ROLE_SEARCH_PAYMENT']);
    await load('SHIPPED', []);

    expect(element().querySelector('[data-action="status"]')).toBeNull();
  });

  it('keeps the dialog open with the API message on a 400', async () => {
    await load('SHIPPED', []);

    element().querySelector<HTMLButtonElement>('[data-action="status"]')!.click();
    TestBed.tick();

    const textarea = document.querySelector<HTMLTextAreaElement>('am-status-dialog textarea')!;
    textarea.value = 'Extravio';
    textarea.dispatchEvent(new Event('input'));
    document.querySelector<HTMLButtonElement>('[data-submit]')!.click();

    const put = httpMock.expectOne(apiUrl('/orders/9/status'));

    expect(put.request.body).toEqual({ status: 'DELIVERED', notes: 'Extravio' });
    put.flush([{ userMessage: 'Transição inválida.' }], { status: 400, statusText: 'Bad Request' });
    TestBed.tick();

    expect(document.querySelector('am-status-dialog')).not.toBeNull();
    expect(document.querySelector('am-status-dialog [role="alert"]')!.textContent).toContain(
      'Transição inválida.',
    );
  });

  it('confirms a pending PIX, posts the confirmation and reloads order and payments', async () => {
    await load();

    element().querySelector<HTMLButtonElement>('[data-action="confirm-payment"]')!.click();
    TestBed.tick();

    expect(document.querySelector('am-confirm-dialog')!.textContent).toContain(
      'Confirmar que o PIX de R$900 foi recebido?',
    );

    document
      .querySelector<HTMLButtonElement>('am-confirm-dialog button:not([data-cancel])')!
      .click();

    await vi.waitFor(() => {
      const post = httpMock.expectOne(apiUrl('/payments/4/confirm'));

      expect(post.request.method).toBe('POST');
      post.flush(payment('APPROVED'));
    });

    await vi.waitFor(() => {
      httpMock.expectOne(apiUrl('/orders/9')).flush(order('PAID'));
      httpMock
        .expectOne((r) => r.url === apiUrl('/orders/9/payments'))
        .flush(pageOf([payment('APPROVED')]));
    });
  });

  it('shows no confirm button for an approved PIX or without ROLE_UPDATE_ORDER_STATUS', async () => {
    await load('PAID', [payment('APPROVED')]);

    expect(element().querySelector('[data-action="confirm-payment"]')).toBeNull();
  });

  it('loads more history and payments pages on demand', async () => {
    harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/admin/pedidos/9');
    const more = (n: number) => ({
      page: { size: 20, number: n, totalElements: 40, totalPages: 2 },
    });

    await vi.waitFor(() => {
      httpMock.expectOne(apiUrl('/orders/9')).flush(order('PAID'));
      httpMock
        .expectOne(`${apiUrl('/orders/9/status-history')}?page=0&size=20`)
        .flush({ content: HISTORY, ...more(0) });
      httpMock
        .expectOne(`${apiUrl('/orders/9/payments')}?page=0&size=20`)
        .flush({ content: [payment('APPROVED')], ...more(0) });
    });
    await navigation;
    harness.detectChanges();

    element().querySelector<HTMLButtonElement>('[data-action="more-history"]')!.click();
    httpMock
      .expectOne(`${apiUrl('/orders/9/status-history')}?page=1&size=20`)
      .flush({ content: HISTORY.map((change) => ({ ...change, id: change.id + 10 })), ...more(1) });
    element().querySelector<HTMLButtonElement>('[data-action="more-payments"]')!.click();
    httpMock
      .expectOne(`${apiUrl('/orders/9/payments')}?page=1&size=20`)
      .flush({ content: [payment('APPROVED')], ...more(1) });
    harness.detectChanges();

    expect(element().querySelectorAll('[data-history] li').length).toBe(HISTORY.length * 2);
    expect(element().querySelector('[data-action="more-history"]')).toBeNull();
    expect(element().querySelector('[data-action="more-payments"]')).toBeNull();
  });
});
