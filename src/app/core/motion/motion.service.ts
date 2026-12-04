import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const SCROLL_LOCK_CLASS = 'scroll-locked';

/** Centraliza a preferência de movimento reduzido, o scroll suave e o ScrollTrigger. */
@Injectable({ providedIn: 'root' })
export class MotionService {
  private readonly reducedState = signal(false);
  private lenis: Lenis | null = null;
  private scrollTriggerReady = false;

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

  /** Registra o ScrollTrigger uma única vez e o devolve, já sincronizado com o Lenis ativo. */
  scrollTrigger(): typeof ScrollTrigger {
    if (!this.scrollTriggerReady) {
      gsap.registerPlugin(ScrollTrigger);
      this.scrollTriggerReady = true;
    }

    return ScrollTrigger;
  }

  /** Inicia o Lenis no ticker do GSAP e devolve a função que o destrói; nada com movimento reduzido. */
  smoothScroll(): () => void {
    if (this.reduced()) {
      return () => undefined;
    }

    const lenis = new Lenis();
    const trigger = this.scrollTrigger();
    const tick = (time: number) => lenis.raf(time * 1000);

    // o ScrollTrigger recalcula a cada passo do Lenis, e os dois andam no mesmo relógio
    lenis.on('scroll', trigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    this.lenis = lenis;

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();

      if (this.lenis === lenis) {
        this.lenis = null;
      }
    };
  }

  /** Rola até o alvo, suave quando o Lenis está ativo e o movimento é permitido. */
  scrollTo(target: number | HTMLElement): void {
    if (this.lenis) {
      this.lenis.scrollTo(target);

      return;
    }

    const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + scrollY;

    window.scrollTo({ top, behavior: this.reduced() ? 'auto' : 'smooth' });
  }

  /** Trava (ou libera) a rolagem da página, por exemplo enquanto um menu em tela cheia está aberto. */
  lockScroll(locked: boolean): void {
    document.documentElement.classList.toggle(SCROLL_LOCK_CLASS, locked);

    if (locked) {
      this.lenis?.stop();
    } else {
      this.lenis?.start();
    }
  }
}
