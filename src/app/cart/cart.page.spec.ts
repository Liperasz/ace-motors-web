import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LOCALE_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { apiUrl } from '../core/api/api-url';
import { AuthService } from '../core/auth/auth.service';
import { ConfirmService } from '../core/confirm/confirm.service';
import { MotionService } from '../core/motion/motion.service';
import { Cart, CartItem } from './cart.models';
import { CartService } from './cart.service';
import { CartPage } from './cart.page';

registerLocaleData(localePt);

function item(overrides: Partial<CartItem> = {}): CartItem {
  return {
    id: 1,
    productId: 4,
    productName: 'Ace Altitude 600',
    coverImageUrl: null,
    productStatus: 'ACTIVE',
    unitPrice: 1000,
    quantity: 2,
    subtotal: 2000,
    ...overrides,
  };
}

function cart(items: CartItem[]): Cart {
  return {
    id: 1,
    items,
    totalQuantity: items.reduce((sum, entry) => sum + entry.quantity, 0),
    total: items.reduce((sum, entry) => sum + entry.subtotal, 0),
  };
}

describe('CartPage', () => {
  const ask = vi.fn();
  let http: HttpTestingController;
  let element: HTMLElement;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    ask.mockReset();

    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'carrinho', component: CartPage }]),
        { provide: AuthService, useValue: { profile: signal(null) } },
        { provide: ConfirmService, useValue: { ask } },
        { provide: MotionService, useValue: { reduced: () => true } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function render(items: CartItem[]): Promise<void> {
    // deixa o efeito inicial do serviço rodar antes de carregar o carrinho
    TestBed.inject(CartService);
    TestBed.tick();
    TestBed.inject(CartService).load().subscribe();
    http.expectOne(apiUrl('/me/cart')).flush(cart(items));

    harness = await RouterTestingHarness.create('/carrinho');
    element = harness.routeNativeElement as HTMLElement;
  }

  function reload(items: CartItem[]): void {
    http.expectOne(apiUrl('/me/cart')).flush(cart(items));
  }

  function buttonByText(text: string): HTMLButtonElement {
    return Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes(text),
    ) as HTMLButtonElement;
  }

  it('shows the empty state with a link to the collection', async () => {
    await render([]);

    expect(element.textContent).toContain('Seu carrinho está vazio.');
    expect(element.querySelector('a[href="/colecao"]')?.textContent).toContain('Ver a coleção');
  });

  it('lists the item with a link to the product and the line subtotal', async () => {
    await render([item()]);

    expect(element.querySelector('a[href="/colecao/4"]')?.textContent).toContain(
      'Ace Altitude 600',
    );
    expect(element.textContent).toMatch(/R\$\s2\.000/);
  });

  it('sends the new quantity with PUT when + is pressed', async () => {
    await render([item()]);

    buttonByText('+').click();

    const put = http.expectOne(apiUrl('/me/cart/items/1'));
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ quantity: 3 });
    put.flush({});
    reload([item({ quantity: 3, subtotal: 3000 })]);
  });

  it('clamps a typed quantity to the 1 to 99 range', async () => {
    await render([item()]);

    const input = element.querySelector<HTMLInputElement>('input[type="number"]')!;
    input.value = '150';
    input.dispatchEvent(new Event('change'));

    const put = http.expectOne(apiUrl('/me/cart/items/1'));
    expect(put.request.body).toEqual({ quantity: 99 });
    put.flush({});
    reload([item({ quantity: 99, subtotal: 99000 })]);
  });

  it('does not go below 1 with the - button', async () => {
    await render([item({ quantity: 1, subtotal: 1000 })]);

    expect(buttonByText('−').disabled).toBe(true);
  });

  it('removes an item with DELETE', async () => {
    await render([item()]);

    buttonByText('Remover').click();

    const request = http.expectOne(apiUrl('/me/cart/items/1'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    reload([]);
  });

  it('asks before clearing and clears only when confirmed', async () => {
    ask.mockResolvedValue(true);
    await render([item()]);

    buttonByText('Esvaziar carrinho').click();

    expect(ask).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Esvaziar o carrinho?', confirmLabel: 'Esvaziar' }),
    );

    const request = await vi.waitFor(() => http.expectOne(apiUrl('/me/cart')));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    reload([]);
  });

  it('does not clear when the confirmation is refused', async () => {
    ask.mockResolvedValue(false);
    await render([item()]);

    buttonByText('Esvaziar carrinho').click();
    await vi.waitFor(() => expect(ask).toHaveBeenCalled());
    await Promise.resolve();

    http.expectNone(apiUrl('/me/cart'));
  });

  it('flags a sold out item and leaves it out of the subtotal', async () => {
    await render([
      item(),
      item({ id: 2, productId: 5, productStatus: 'OUT_OF_STOCK', subtotal: 9000, quantity: 1 }),
    ]);

    const summary = element.querySelector('.cart__summary')!.textContent!;

    expect(element.textContent).toContain('Esgotado — não entra no pedido');
    expect(summary).toMatch(/R\$\s2\.000/);
    expect(summary).not.toMatch(/11\.000/);
  });

  it('disables "Finalizar compra" when no item is available', async () => {
    await render([item({ productStatus: 'OUT_OF_STOCK' })]);

    const checkout = element.querySelector<HTMLElement>('.cart__checkout')!;

    expect((checkout as HTMLButtonElement).disabled).toBe(true);
  });

  it('links "Finalizar compra" to the checkout when there is an available item', async () => {
    await render([item()]);

    expect(element.querySelector('.cart__checkout')?.getAttribute('href')).toBe(
      '/finalizar-compra',
    );
  });
});
