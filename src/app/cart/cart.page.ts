import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { ConfirmService } from '../core/confirm/confirm.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { RevealDirective } from '../shared/motion/reveal.directive';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';
import { StageComponent } from '../shared/stage/stage.component';
import { availableItems, availableTotal, Cart, CartItem } from './cart.models';
import { CartService } from './cart.service';

const MIN_QUANTITY = 1;
const MAX_QUANTITY = 99;

@Component({
  selector: 'am-cart-page',
  imports: [CurrencyPipe, RouterLink, StageComponent, PageHeadingComponent, RevealDirective],
  templateUrl: './cart.page.html',
  styleUrl: './cart.page.scss',
})
export class CartPage {
  private readonly cartService = inject(CartService);
  private readonly confirm = inject(ConfirmService);
  private readonly errorHandler = inject(ErrorHandlerService);

  protected readonly cart = this.cartService.cart;
  protected readonly busy = signal(false);
  protected readonly hasAvailable = computed(() => this.availableCount(this.cart()) > 0);
  protected readonly subtotal = computed(() => {
    const cart = this.cart();

    return cart ? availableTotal(cart) : 0;
  });

  protected readonly minQuantity = MIN_QUANTITY;
  protected readonly maxQuantity = MAX_QUANTITY;

  protected changeQuantity(item: CartItem, quantity: number): void {
    const clamped = Math.min(
      MAX_QUANTITY,
      Math.max(MIN_QUANTITY, Math.trunc(quantity) || MIN_QUANTITY),
    );

    if (clamped === item.quantity) {
      return;
    }

    this.run(this.cartService.setQuantity(item.id, clamped));
  }

  protected onQuantityTyped(item: CartItem, event: Event): void {
    const input = event.target as HTMLInputElement;

    this.changeQuantity(item, Number(input.value));

    // devolve o valor válido ao campo mesmo quando nada foi enviado
    input.value = String(item.quantity);
  }

  protected remove(item: CartItem): void {
    this.run(this.cartService.remove(item.id));
  }

  protected async clear(): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Esvaziar o carrinho?',
      message: 'Todos os veículos serão retirados do carrinho.',
      confirmLabel: 'Esvaziar',
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    this.run(this.cartService.clear());
  }

  private availableCount(cart: Cart | null): number {
    return cart ? availableItems(cart).length : 0;
  }

  // uma mutação por vez: os botões ficam desabilitados enquanto a requisição está no ar
  private run(request: Observable<Cart>): void {
    if (this.busy()) {
      return;
    }

    this.busy.set(true);

    request.subscribe({
      next: () => this.busy.set(false),
      error: (error) => {
        this.busy.set(false);
        this.errorHandler.handle(error);
      },
    });
  }
}
