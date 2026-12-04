import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';

interface AccountLink {
  label: string;
  path: string;
  clientOnly: boolean;
}

const LINKS: AccountLink[] = [
  { label: 'Perfil', path: '/conta', clientOnly: false },
  { label: 'Endereços', path: '/conta/enderecos', clientOnly: true },
  { label: 'Telefones', path: '/conta/telefones', clientOnly: true },
  { label: 'Formas de pagamento', path: '/conta/pagamentos', clientOnly: true },
  { label: 'Favoritos', path: '/conta/favoritos', clientOnly: true },
];

/** Casca da área da conta: navegação lateral (abas no topo no celular) e conteúdo à direita. */
@Component({
  selector: 'am-account-page',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './account.page.html',
  styleUrl: './account.page.scss',
})
export class AccountPage {
  private readonly authService = inject(AuthService);

  // o administrador só tem o perfil
  protected readonly links = computed(() => {
    const isClient = this.authService.profile()?.userType === 'CLIENT';

    return LINKS.filter((link) => isClient || !link.clientOnly);
  });
  protected readonly firstName = computed(
    () => this.authService.profile()?.name.split(' ')[0] ?? '',
  );
}
