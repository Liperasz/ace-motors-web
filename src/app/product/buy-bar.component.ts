import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { FavoriteService } from '../account/favorite.service';
import { CartService } from '../cart/cart.service';
import { Product } from '../catalog/catalog.models';
import { AuthService } from '../core/auth/auth.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { ToastService } from '../core/toast/toast.service';

/** Barra de compra fixa no rodapé da página do veículo. */
@Component({
  selector: 'am-buy-bar',
  imports: [CurrencyPipe],
  templateUrl: './buy-bar.component.html',
  styleUrl: './buy-bar.component.scss',
})
export class BuyBarComponent {
  readonly product = input.required<Product>();

  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly favorites = inject(FavoriteService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly errorHandler = inject(ErrorHandlerService);

  protected readonly adding = signal(false);
  protected readonly soldOut = computed(() => this.product().status === 'OUT_OF_STOCK');
  protected readonly visible = computed(() => this.auth.profile()?.userType !== 'ADMINISTRATOR');
  protected readonly favoriting = signal(false);
  protected readonly favorited = computed(() => this.favorites.ids().has(this.product().id));

  constructor() {
    // carrega os favoritos uma vez para o botão nascer no estado certo
    effect(() => {
      if (this.auth.profile()?.userType === 'CLIENT') {
        this.favorites.ensureLoaded();
      }
    });
  }

  protected add(): void {
    const { id } = this.product();

    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/entrar'], { queryParams: { redirect: `/colecao/${id}` } });

      return;
    }

    this.adding.set(true);

    this.cart.add(id).subscribe({
      next: () => {
        this.adding.set(false);
        this.toast.show('Adicionado ao carrinho.');
      },
      error: (error) => {
        this.adding.set(false);
        this.errorHandler.handle(error);
      },
    });
  }

  protected toggleFavorite(): void {
    const { id } = this.product();

    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/entrar'], { queryParams: { redirect: `/colecao/${id}` } });

      return;
    }

    const favoriteId = this.favorites.ids().get(id);
    const request: Observable<unknown> =
      favoriteId === undefined ? this.favorites.add(id) : this.favorites.remove(favoriteId);

    this.favoriting.set(true);

    request.subscribe({
      next: () => this.favoriting.set(false),
      error: (error) => {
        this.favoriting.set(false);
        this.errorHandler.handle(error);
      },
    });
  }
}
