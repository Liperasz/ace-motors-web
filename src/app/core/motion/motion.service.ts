import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import Lenis from 'lenis';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** Centraliza a preferência de movimento reduzido e o scroll suave das páginas de vitrine. */
@Injectable({ providedIn: 'root' })
export class MotionService {
  private readonly reducedState = signal(false);

  /** Verdadeiro quando o usuário pediu menos movimento (atualiza ao vivo). */
  readonly reduced = this.reducedState.asReadonly();

  constructor() {
    // em ambientes sem matchMedia (jsdom, por exemplo) considera movimento normal
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const onChange = (event: { matches: boolean }) => this.reducedState.set(event.matches);

    this.reducedState.set(query.matches);
    query.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', onChange));
  }

  /** Inicia o Lenis e devolve a função que o destrói; não faz nada com movimento reduzido. */
  smoothScroll(): () => void {
    if (this.reduced()) {
      return () => undefined;
    }

    const lenis = new Lenis();
    let frameId = requestAnimationFrame(function raf(time: number) {
      lenis.raf(time);
      frameId = requestAnimationFrame(raf);
    });

    return () => {
      cancelAnimationFrame(frameId);
      lenis.destroy();
    };
  }
}
