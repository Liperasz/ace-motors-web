import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { apiUrl } from '../core/api/api-url';
import { AuthService } from '../core/auth/auth.service';
import { availableItems, availableTotal, Cart, CartItem } from './cart.models';
import { CartService } from './cart.service';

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

describe('CartService', () => {
  const profile = signal<{ userType: string } | null>(null);
  let service: CartService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    profile.set(null);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { profile } },
      ],
    });
    service = TestBed.inject(CartService);
    httpMock = TestBed.inject(HttpTestingController);
    TestBed.tick();
  });

  afterEach(() => httpMock.verify());

  it('starts empty with a zero count', () => {
    expect(service.cart()).toBeNull();
    expect(service.count()).toBe(0);
  });

  it('adds with POST then reloads the cart and updates the count', () => {
    service.add(4, 3).subscribe();

    const post = httpMock.expectOne(apiUrl('/me/cart/items'));
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ productId: 4, quantity: 3 });
    post.flush({});

    httpMock.expectOne(apiUrl('/me/cart')).flush(cart([item({ quantity: 3, subtotal: 3000 })]));

    expect(service.count()).toBe(3);
  });

  it('sets the quantity with PUT and reloads', () => {
    service.setQuantity(1, 5).subscribe();

    const put = httpMock.expectOne(apiUrl('/me/cart/items/1'));
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ quantity: 5 });
    put.flush({});

    httpMock.expectOne(apiUrl('/me/cart')).flush(cart([item({ quantity: 5, subtotal: 5000 })]));

    expect(service.count()).toBe(5);
  });

  it('removes an item with DELETE and reloads', () => {
    service.remove(1).subscribe();

    const request = httpMock.expectOne(apiUrl('/me/cart/items/1'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    httpMock.expectOne(apiUrl('/me/cart')).flush(cart([]));

    expect(service.count()).toBe(0);
  });

  it('clears the cart with DELETE /me/cart and reloads', () => {
    service.clear().subscribe();

    const request = httpMock.expectOne(apiUrl('/me/cart'));
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    httpMock.expectOne(apiUrl('/me/cart')).flush(cart([]));

    expect(service.cart()?.items).toEqual([]);
  });

  it('loads the cart when a client appears and drops it on logout', () => {
    profile.set({ userType: 'CLIENT' });
    TestBed.tick();

    httpMock.expectOne(apiUrl('/me/cart')).flush(cart([item()]));
    expect(service.count()).toBe(2);

    profile.set(null);
    TestBed.tick();

    expect(service.cart()).toBeNull();
    expect(service.count()).toBe(0);
  });

  it('does not load the cart for an administrator', () => {
    profile.set({ userType: 'ADMINISTRATOR' });
    TestBed.tick();

    httpMock.expectNone(apiUrl('/me/cart'));
  });
});

describe('cart helpers', () => {
  const mixed = cart([
    item({ id: 1, subtotal: 2000 }),
    item({ id: 2, productStatus: 'OUT_OF_STOCK', subtotal: 9000 }),
  ]);

  it('keeps only active items', () => {
    expect(availableItems(mixed).map((entry) => entry.id)).toEqual([1]);
  });

  it('totals only the active items', () => {
    expect(availableTotal(mixed)).toBe(2000);
  });
});
