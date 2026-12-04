import { A11yModule } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { CartService } from '../../cart/cart.service';
import { AuthService } from '../auth/auth.service';
import { ToastService } from '../toast/toast.service';

const COMPACT_QUERY = '(max-width: 767px)';

@Component({
  selector: 'am-header',
  imports: [RouterLink, A11yModule, CdkMenu, CdkMenuItem, CdkMenuTrigger],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  host: { '(document:keydown.escape)': 'closeMenu()' },
})
export class HeaderComponent {
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  protected readonly cartCount = inject(CartService).count;
  protected readonly cartLabel = computed(() => {
    const count = this.cartCount();

    return count > 0 ? `Carrinho (${count})` : 'Carrinho';
  });
  protected readonly menuOpen = signal(false);

  // abaixo do breakpoint os links saem da barra e vão para o menu em tela cheia
  protected readonly isCompact = toSignal(
    inject(BreakpointObserver)
      .observe(COMPACT_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  protected readonly isClient = computed(() => this.authService.profile()?.userType === 'CLIENT');
  protected readonly firstName = computed(
    () => this.authService.profile()?.name.split(' ')[0] ?? '',
  );

  protected openMenu(): void {
    this.menuOpen.set(true);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected async logout(): Promise<void> {
    this.closeMenu();

    try {
      await this.authService.logout();
    } catch {
      // a revogação falhou (rede, servidor): a sessão local é encerrada mesmo assim
      this.authService.clearSession();
    }

    await this.router.navigateByUrl('/');
    this.toastService.show('Até breve.');
  }
}
