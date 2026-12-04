import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RevealDirective } from '../../shared/motion/reveal.directive';
import { AuthService } from '../auth/auth.service';
import { MotionService } from '../motion/motion.service';

const CONCIERGE_EMAIL = 'concierge@acemotors.example';

/** Rodapé: concierge, atalhos e a marca no seu próprio palco. */
@Component({
  selector: 'am-footer',
  imports: [RouterLink, RevealDirective],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
})
export class FooterComponent {
  protected readonly authService = inject(AuthService);
  private readonly motion = inject(MotionService);

  protected readonly conciergeEmail = CONCIERGE_EMAIL;
  protected readonly year = new Date().getFullYear();

  protected backToTop(): void {
    this.motion.scrollTo(0);
  }
}
