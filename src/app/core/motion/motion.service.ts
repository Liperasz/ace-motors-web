import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import type { gsap as Gsap } from 'gsap';
import type { ScrollTrigger as ScrollTriggerPlugin } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const SCROLL_LOCK_CLASS = 'scroll-locked';

/**
 * Centraliza a preferência de movimento reduzido, o scroll suave e o ScrollTrigger.
 * GSAP, ScrollTrigger e Lenis são baixados sob demanda, fora do pacote inicial.
 */
@Injectable({ providedIn: 'root' })
export class MotionService {
  private readonly reducedState = signal(false);
  private lenis: Lenis | null = null;
  private gsapModule: Promise<typeof Gsap> | null = null;
  private scrollTriggerModule: Promise<typeof ScrollTriggerPlugin> | null = null;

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

  /** Baixa o GSAP uma única vez (a segunda chamada reaproveita a mesma promessa). */
  gsap(): Promise<typeof Gsap> {
    this.gsapModule ??= import('gsap').then((module) => module.gsap);

    return this.gsapModule;
  }

  /** Registra o ScrollTrigger uma única vez e o devolve, já sincronizado com o Lenis ativo. */
  scrollTrigger(): Promise<typeof ScrollTriggerPlugin> {
    this.scrollTriggerModule ??= Promise.all([this.gsap(), import('gsap/ScrollTrigger')]).then(
      ([gsap, module]) => {
        gsap.registerPlugin(module.ScrollTrigger);

        return module.ScrollTrigger;
      },
    );

    return this.scrollTriggerModule;
  }

  /** Inicia o Lenis no ticker do GSAP e devolve a função que o destrói; nada com movimento reduzido. */
  smoothScroll(): () => void {
    if (this.reduced()) {
      return () => undefined;
    }

    let stopped = false;
    let stop = () => {
      stopped = true;
    };

    // a página pode fechar antes dos módulos chegarem: nesse caso nada é ligado
    Promise.all([this.gsap(), this.scrollTrigger(), import('lenis')]).then(
      ([gsap, trigger, module]) => {
        if (stopped) {
          return;
        }

        const lenis = new module.default();
        const tick = (time: number) => lenis.raf(time * 1000);

        // o ScrollTrigger recalcula a cada passo do Lenis, e os dois andam no mesmo relógio
        lenis.on('scroll', trigger.update);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
        this.lenis = lenis;

        stop = () => {
          gsap.ticker.remove(tick);
          lenis.destroy();

          if (this.lenis === lenis) {
            this.lenis = null;
          }
        };
      },
    );

    return () => stop();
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
