import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { RevealDirective } from '../../shared/motion/reveal.directive';
import { AuthService } from '../auth/auth.service';
import { MotionService } from '../motion/motion.service';

const CONCIERGE_EMAIL = 'acemotors.contato@gmail.com';

/** Rodapé: concierge, atalhos e a marca no seu próprio palco. */
@Component({
  selector: 'am-footer',
  imports: [RouterLink, RevealDirective],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
  host: {
    '[class.footer-host--compact]': 'compact()',
  },
})
export class FooterComponent {
  protected readonly authService = inject(AuthService);
  private readonly motion = inject(MotionService);

  protected readonly conciergeEmail = CONCIERGE_EMAIL;
  protected readonly year = new Date().getFullYear();

  // só as páginas da vitrine (data.footer = 'full') levam a marca gigante; as telas calmas ficam com a versão curta
  private readonly router = inject(Router);
  protected readonly compact = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => footerOf(this.router.routerState.snapshot.root) !== 'full'),
    ),
    { initialValue: false },
  );

  protected backToTop(): void {
    this.motion.scrollTo(0);
  }
}

// o filho mais profundo da rota ativa decide; sem indicação, o rodapé é o curto
function footerOf(route: ActivatedRouteSnapshot): string | undefined {
  let current = route;

  while (current.firstChild) {
    current = current.firstChild;
  }

  return current.data['footer'];
}
