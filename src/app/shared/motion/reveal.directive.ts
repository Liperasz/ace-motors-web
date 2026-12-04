import { DestroyRef, Directive, ElementRef, afterNextRender, inject, input } from '@angular/core';
import { MotionService } from '../../core/motion/motion.service';

export type RevealKind = 'rise' | 'fade' | 'title' | 'lines' | '';

const ARMED_CLASS = 'reveal-armed';
const PLAY_CLASS = 'reveal-play';

/**
 * Revela o elemento quando ele entra na tela (`rise`, `fade`, `title` com máscara e filete, `lines`).
 * Sem IntersectionObserver ou com movimento reduzido não faz nada, e o conteúdo nunca fica escondido.
 */
@Directive({
  selector: '[amReveal]',
  host: {
    '[attr.data-reveal]': "amReveal() || 'rise'",
    '[style.--reveal-delay]': "revealDelay() + 'ms'",
  },
})
export class RevealDirective {
  readonly amReveal = input<RevealKind>('rise');
  readonly revealDelay = input(0);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly motion = inject(MotionService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => this.arm());
  }

  private arm(): void {
    if (this.motion.reduced() || typeof IntersectionObserver === 'undefined') {
      return;
    }

    this.host.classList.add(ARMED_CLASS);

    // o que já está na tela começa a animar logo, sem esperar o observer
    if (this.host.getBoundingClientRect().top < window.innerHeight) {
      this.play();

      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          this.play();
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );

    observer.observe(this.host);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  private play(): void {
    // força o navegador a aplicar o estado inicial antes da transição
    void this.host.offsetWidth;
    this.host.classList.add(PLAY_CLASS);
  }
}
