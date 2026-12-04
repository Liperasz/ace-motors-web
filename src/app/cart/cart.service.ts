import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { Observable, switchMap, tap } from 'rxjs';
import { apiUrl } from '../core/api/api-url';
import { AuthService } from '../core/auth/auth.service';
import { Cart } from './cart.models';

/** Carrinho da pessoa logada, compartilhado entre cabeçalho, barra de compra e página. */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly cartState = signal<Cart | null>(null);

  readonly cart = this.cartState.asReadonly();
  readonly count = computed(() => this.cartState()?.totalQuantity ?? 0);

  constructor() {
    // carrega ao entrar como cliente e esvazia o estado ao sair
    effect(() => {
      const isClient = this.auth.profile()?.userType === 'CLIENT';

      untracked(() => {
        if (isClient) {
          this.load().subscribe({ error: () => this.cartState.set(null) });
        } else {
          this.cartState.set(null);
        }
      });
    });
  }

  load(): Observable<Cart> {
    return this.http.get<Cart>(apiUrl('/me/cart')).pipe(tap((cart) => this.cartState.set(cart)));
  }

  add(productId: number, quantity = 1): Observable<Cart> {
    return this.http
      .post(apiUrl('/me/cart/items'), { productId, quantity })
      .pipe(switchMap(() => this.load()));
  }

  setQuantity(itemId: number, quantity: number): Observable<Cart> {
    return this.http
      .put(apiUrl(`/me/cart/items/${itemId}`), { quantity })
      .pipe(switchMap(() => this.load()));
  }

  remove(itemId: number): Observable<Cart> {
    return this.http.delete(apiUrl(`/me/cart/items/${itemId}`)).pipe(switchMap(() => this.load()));
  }

  clear(): Observable<Cart> {
    return this.http.delete(apiUrl('/me/cart')).pipe(switchMap(() => this.load()));
  }
}
