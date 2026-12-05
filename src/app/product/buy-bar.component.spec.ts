import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID, signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { CartService } from '../cart/cart.service';
import { Product } from '../catalog/catalog.models';
import { AuthService } from '../core/auth/auth.service';
import { Profile } from '../core/auth/auth.models';
import { ToastService } from '../core/toast/toast.service';
import { BuyBarComponent } from './buy-bar.component';

registerLocaleData(localePt);

describe('BuyBarComponent', () => {
  const loggedIn = signal(false);
  const profile = signal<Partial<Profile> | null>(null);
  let addItem: ReturnType<typeof vi.fn>;
  let httpMock: HttpTestingController;
  let show: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<BuyBarComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    loggedIn.set(false);
    profile.set(null);
    addItem = vi.fn().mockReturnValue(of({}));
    show = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        provideRouter([{ path: 'entrar', component: BuyBarComponent }]),
        { provide: AuthService, useValue: { isLoggedIn: loggedIn, profile } },
        { provide: CartService, useValue: { add: addItem } },
        { provide: ToastService, useValue: { show } },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  function render(overrides: Partial<Product> = {}): void {
    fixture = TestBed.createComponent(BuyBarComponent);
    fixture.componentRef.setInput('product', {
      id: 4,
      name: 'Ace Altitude 600',
      price: 95_000_000,
      status: 'ACTIVE',
      ...overrides,
    } as Product);
    fixture.detectChanges();
    element = fixture.nativeElement;
  }

  function favoriteButton(): HTMLButtonElement {
    return element.querySelector('[data-favorite]') as HTMLButtonElement;
  }

  function flushFavorites(content: unknown[]): void {
    httpMock.expectOne(`${apiUrl('/me/favorites')}?page=0&size=2000&sort=createdAt,desc`).flush({
      content,
      page: { size: 2000, number: 0, totalElements: content.length, totalPages: 1 },
    });
    fixture.detectChanges();
  }

  function button(): HTMLButtonElement {
    return element.querySelector('[data-add]') as HTMLButtonElement;
  }

  it('shows the name and the formatted price', () => {
    render();

    expect(element.textContent).toContain('Ace Altitude 600');
    expect(element.textContent).toMatch(/R\$\s95\.000\.000/);
  });

  it('sends a logged out visitor to the login with the way back', async () => {
    render();
    button().click();
    await fixture.whenStable();

    const tree = TestBed.inject(Router).parseUrl(TestBed.inject(Router).url);

    expect(tree.root.children['primary'].segments[0].path).toBe('entrar');
    expect(tree.queryParams['redirect']).toBe('/colecao/4');
    expect(addItem).not.toHaveBeenCalled();
  });

  it('adds to the cart and toasts when a client is logged in', () => {
    loggedIn.set(true);
    profile.set({ userType: 'CLIENT' });
    render();

    button().click();

    expect(addItem).toHaveBeenCalledWith(4);
    expect(show).toHaveBeenCalledWith('Adicionado ao carrinho.');
  });

  it('disables the button and says sold out when out of stock', () => {
    render({ status: 'OUT_OF_STOCK' });

    expect(button().disabled).toBe(true);
    expect(button().textContent).toContain('Esgotado');
  });

  it('is hidden for administrators', () => {
    loggedIn.set(true);
    profile.set({ userType: 'ADMINISTRATOR' });
    render();

    expect(element.querySelector('button')).toBeNull();
  });

  it('toggles the favorite with POST then DELETE, following aria-pressed', () => {
    loggedIn.set(true);
    profile.set({ userType: 'CLIENT' });
    render();
    TestBed.tick();
    flushFavorites([]);

    expect(favoriteButton().getAttribute('aria-pressed')).toBe('false');
    expect(favoriteButton().textContent).toContain('Guardar');

    favoriteButton().click();
    const post = httpMock.expectOne(apiUrl('/me/favorites'));

    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ productId: 4 });
    post.flush({ id: 12, product: { id: 4 }, createdAt: '2026-01-01T00:00:00Z' });
    fixture.detectChanges();

    expect(favoriteButton().getAttribute('aria-pressed')).toBe('true');
    expect(favoriteButton().textContent).toContain('Guardado');

    favoriteButton().click();
    const remove = httpMock.expectOne(apiUrl('/me/favorites/12'));

    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
    fixture.detectChanges();

    expect(favoriteButton().getAttribute('aria-pressed')).toBe('false');
  });

  it('starts pressed when the product is already a favorite', () => {
    loggedIn.set(true);
    profile.set({ userType: 'CLIENT' });
    render();
    TestBed.tick();
    flushFavorites([{ id: 3, product: { id: 4 }, createdAt: '2026-01-01T00:00:00Z' }]);

    expect(favoriteButton().getAttribute('aria-pressed')).toBe('true');
  });

  it('sends a visitor who clicks the favorite toggle to the login', async () => {
    render();
    favoriteButton().click();
    await fixture.whenStable();

    const router = TestBed.inject(Router);

    expect(router.parseUrl(router.url).queryParams['redirect']).toBe('/colecao/4');
    httpMock.expectNone(apiUrl('/me/favorites'));
  });
});
