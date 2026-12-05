import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LOCALE_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Address } from '../account/account.models';
import { CartItem } from '../cart/cart.models';
import { CartService } from '../cart/cart.service';
import { apiUrl } from '../core/api/api-url';
import { AuthService } from '../core/auth/auth.service';
import { Profile } from '../core/auth/auth.models';
import { ToastService } from '../core/toast/toast.service';
import { Order } from '../orders/orders.models';
import { CheckoutPage } from './checkout.page';

registerLocaleData(localePt);

const ADDRESS: Address = {
  id: 5,
  street: 'Rua das Flores',
  number: '10',
  complement: null,
  neighborhood: 'Centro',
  city: 'Curitiba',
  state: 'PR',
  zipCode: '80000-000',
  createdAt: '2026-12-01T10:00:00Z',
};

function item(
  id: number,
  subtotal: number,
  status: CartItem['productStatus'] = 'ACTIVE',
): CartItem {
  return {
    id,
    productId: id + 10,
    productName: `Carro ${id}`,
    coverImageUrl: null,
    productStatus: status,
    unitPrice: subtotal,
    quantity: 1,
    subtotal,
  };
}

function cart(items: CartItem[]) {
  return { id: 1, items, totalQuantity: items.length, total: 0 };
}

describe('CheckoutPage', () => {
  const profile = signal<Partial<Profile> | null>({ userType: 'CLIENT', status: 'ACTIVE' });
  let http: HttpTestingController;
  let router: Router;
  let element: HTMLElement;

  beforeEach(() => {
    profile.set({ userType: 'CLIENT', status: 'ACTIVE' });

    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'finalizar-compra', component: CheckoutPage },
          { path: 'carrinho', children: [] },
          { path: 'pedidos/:id', children: [] },
        ]),
        { provide: AuthService, useValue: { profile } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => http.verify());

  async function render(
    items: CartItem[] = [item(1, 1000), item(2, 500), item(3, 900, 'OUT_OF_STOCK')],
    addressPages = 1,
  ) {
    // deixa o efeito inicial do serviço rodar antes de a página carregar o carrinho
    TestBed.inject(CartService);
    TestBed.tick();

    const harness = await RouterTestingHarness.create('/finalizar-compra');

    element = harness.routeNativeElement as HTMLElement;

    // o efeito do serviço e a página pedem o carrinho; as duas respostas são iguais
    http.match(apiUrl('/me/cart')).forEach((request) => request.flush(cart(items)));
    http
      .expectOne((request) => request.url.startsWith(apiUrl('/me/addresses')))
      .flush({
        content: [ADDRESS],
        page: { size: 10, number: 0, totalElements: 1, totalPages: addressPages },
      });
    harness.detectChanges();
  }

  function click(text: string): void {
    const button = Array.from(element.querySelectorAll<HTMLElement>('button, a')).find((node) =>
      node.textContent?.includes(text),
    );

    button!.click();
  }

  async function toReview(): Promise<void> {
    await render();
    (element.querySelector('input[type=radio]') as HTMLInputElement).click();
    TestBed.tick();
    click('Continuar');
    TestBed.tick();
    click('Continuar sem cupom');
    TestBed.tick();
  }

  const order = {
    id: 77,
    createdAt: new Date().toISOString(),
    status: 'AWAITING_PAYMENT',
  } as Order;

  it('loads more addresses on demand', async () => {
    await render(undefined, 2);

    click('Carregar mais endereços');
    const request = http.expectOne((r) => r.url.startsWith(apiUrl('/me/addresses')));

    expect(request.request.url).toContain('page=1');
    request.flush({
      content: [{ ...ADDRESS, id: 99 }],
      page: { size: 10, number: 1, totalElements: 2, totalPages: 2 },
    });
    TestBed.tick();

    expect(element.querySelectorAll('input[type=radio]').length).toBe(2);
    expect(element.textContent).not.toContain('Carregar mais endereços');
  });

  it('sends the shown total and the selected cart item ids when confirming', async () => {
    await toReview();

    expect(element.textContent).toContain('Carro 1 × 1');
    expect(element.textContent).not.toContain('Carro 3');

    click('Confirmar pedido');

    const request = http.expectOne(apiUrl('/me/orders'));

    expect(request.request.body).toEqual({
      addressId: 5,
      cartItemIds: [1, 2],
      expectedTotal: 1500,
    });

    request.flush(order, { status: 201, statusText: 'Created' });
    http.expectOne(apiUrl('/me/cart')).flush(cart([]));
    TestBed.tick();
    http.match((req) => req.url.includes('/payments') || req.url.includes('/me/payment'));
  });

  it('skips the payment step and goes to the order when it is already paid', async () => {
    await toReview();

    click('Confirmar pedido');

    http
      .expectOne(apiUrl('/me/orders'))
      .flush({ ...order, status: 'PAID' }, { status: 201, statusText: 'Created' });
    http.expectOne(apiUrl('/me/cart')).flush(cart([]));
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();

    expect(router.url).toBe('/pedidos/77');
    expect(TestBed.inject(ToastService).toasts()[0].message).toBe(
      'Pedido confirmado. Seu cupom cobriu o valor total.',
    );
  });

  it('sends a single request on a double click', async () => {
    await toReview();

    click('Confirmar pedido');
    click('Confirmar pedido');

    http.expectOne(apiUrl('/me/orders')).flush(order);
    http.expectOne(apiUrl('/me/cart')).flush(cart([]));
    http.match(() => true);
  });

  it('reloads the cart on 409 and shows the changed values message without navigating', async () => {
    await toReview();

    click('Confirmar pedido');
    http
      .expectOne(apiUrl('/me/orders'))
      .flush([{ userMessage: 'preço mudou' }], { status: 409, statusText: 'Conflict' });
    http.expectOne(apiUrl('/me/cart')).flush(cart([item(1, 1200), item(2, 500)]));
    TestBed.tick();

    expect(element.textContent).toContain(
      'Os valores mudaram desde a revisão. Confira o novo total.',
    );
    expect(element.textContent).toContain('R$\u00a01.700');
    expect(router.url).toBe('/finalizar-compra');
  });

  it('shows the api message and holds the coupon button for the Retry-After time on 429', async () => {
    await render();
    (element.querySelector('input[type=radio]') as HTMLInputElement).click();
    TestBed.tick();
    click('Continuar');
    TestBed.tick();

    const input = element.querySelector<HTMLInputElement>('#checkout-coupon-code')!;

    input.value = 'ACE10';
    input.dispatchEvent(new Event('input'));
    click('Aplicar');
    http
      .expectOne((request) => request.url.startsWith(apiUrl('/me/coupons/validate')))
      .flush([{ code: 'coupon.too-many-attempts', userMessage: 'Muitas consultas de cupom.' }], {
        status: 429,
        statusText: 'Too Many Requests',
        headers: { 'Retry-After': '30' },
      });
    TestBed.tick();

    const apply = Array.from(element.querySelectorAll<HTMLButtonElement>('button')).find((node) =>
      node.textContent?.includes('Aplicar'),
    )!;

    expect(element.textContent).toContain('Muitas consultas de cupom.');
    expect(apply.disabled).toBe(true);
    expect(apply.textContent).toContain('Aplicar em 0:30');
  });

  it('shows only the notice, with no stepper, for an inactive account', async () => {
    profile.set({ userType: 'CLIENT', status: 'INACTIVE' });
    TestBed.inject(CartService);
    TestBed.tick();

    const harness = await RouterTestingHarness.create('/finalizar-compra');

    http.match(() => true);

    expect(harness.routeNativeElement?.textContent).toContain(
      'Reative sua conta no aviso acima para finalizar a compra.',
    );
    expect(harness.routeNativeElement?.querySelector('am-inactive-notice')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('am-stepper')).toBeNull();
  });

  it('redirects to the cart when nothing is available', async () => {
    await render([item(3, 900, 'OUT_OF_STOCK')]);
    await new Promise((resolve) => setTimeout(resolve));

    expect(router.url).toBe('/carrinho');
  });
});
