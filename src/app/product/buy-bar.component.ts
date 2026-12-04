import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Product } from '../catalog/catalog.models';
import { AuthService } from '../core/auth/auth.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { ToastService } from '../core/toast/toast.service';
import { CartApiService } from './cart-api.service';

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
  private readonly cart = inject(CartApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly errorHandler = inject(ErrorHandlerService);

  protected readonly adding = signal(false);
  protected readonly soldOut = computed(() => this.product().status === 'OUT_OF_STOCK');
  protected readonly visible = computed(() => this.auth.profile()?.userType !== 'ADMINISTRATOR');

  protected add(): void {
    const { id } = this.product();

    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/entrar'], { queryParams: { redirect: `/colecao/${id}` } });

      return;
    }

    this.adding.set(true);

    this.cart.addItem(id).subscribe({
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
}
