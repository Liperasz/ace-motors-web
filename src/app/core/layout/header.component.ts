import { A11yModule } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import type { gsap } from 'gsap';
import { map } from 'rxjs';
import { CartService } from '../../cart/cart.service';
import { AuthService } from '../auth/auth.service';
import { MotionService } from '../motion/motion.service';
import { ToastService } from '../toast/toast.service';

// abaixo do tablet em paisagem os links saem da barra e vão para o menu em tela cheia
const COMPACT_QUERY = '(max-width: 1023px)';
const SCROLLED_OFFSET = 24;
const CONCIERGE_EMAIL = 'acemotors.contato@gmail.com';

@Component({
  selector: 'am-header',
  imports: [RouterLink, RouterLinkActive, A11yModule, CdkMenu, CdkMenuItem, CdkMenuTrigger],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  host: {
    '(document:keydown.escape)': 'closeMenu()',
    '(window:scroll)': 'onScroll()',
  },
})
export class HeaderComponent {
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);
  private readonly motion = inject(MotionService);
  private readonly injector = inject(Injector);

  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');
  private timeline: gsap.core.Timeline | null = null;

  protected readonly conciergeEmail = CONCIERGE_EMAIL;
  protected readonly conciergeHref = `mailto:${CONCIERGE_EMAIL}`;
  protected readonly cartCount = inject(CartService).count;
  protected readonly cartLabel = computed(() => {
    const count = this.cartCount();

    return count > 0 ? `Carrinho (${count})` : 'Carrinho';
  });
  protected readonly menuOpen = signal(false);
  protected readonly scrolled = signal(false);

  protected readonly isCompact = toSignal(
    inject(BreakpointObserver)
      .observe(COMPACT_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  protected readonly isAdmin = computed(
    () => this.authService.profile()?.userType === 'ADMINISTRATOR',
  );
  protected readonly isClient = computed(() => this.authService.profile()?.userType === 'CLIENT');
  protected readonly firstName = computed(
    () => this.authService.profile()?.name.split(' ')[0] ?? '',
  );

  constructor() {
    // se a tela crescer com o menu aberto, ele some e a rolagem volta
    effect(() => {
      if (!this.isCompact() && this.menuOpen()) {
        this.finishClosing(false);
      }
    });

    // baixa o GSAP com o navegador ocioso, para a cortina já estar pronta no primeiro toque
    afterNextRender(() => {
      if (!this.motion.reduced()) {
        const idle =
          window.requestIdleCallback ?? ((callback: () => void) => setTimeout(callback, 1500));

        idle(() => void this.motion.gsap());
      }
    });

    inject(DestroyRef).onDestroy(() => {
      this.timeline?.kill();
      this.motion.lockScroll(false);
    });
  }

  protected onScroll(): void {
    this.scrolled.set(window.scrollY > SCROLLED_OFFSET);
  }

  protected openMenu(): void {
    if (this.menuOpen()) {
      return;
    }

    this.menuOpen.set(true);
    this.motion.lockScroll(true);
    afterNextRender(() => void this.playOpening(), { injector: this.injector });
  }

  protected async closeMenu(): Promise<void> {
    if (!this.menuOpen()) {
      return;
    }

    const panel = this.menu()?.nativeElement;

    if (this.motion.reduced() || !panel) {
      this.finishClosing(true);

      return;
    }

    const gsap = await this.motion.gsap();

    // os links saem primeiro e a cortina sobe em seguida
    this.timeline?.kill();
    this.timeline = gsap
      .timeline({ onComplete: () => this.finishClosing(true) })
      .to(panel.querySelectorAll('.mask-line > span'), {
        yPercent: -110,
        duration: 0.35,
        ease: 'power2.in',
        stagger: 0.03,
      })
      .to(
        panel.querySelectorAll('.menu__account, .menu__concierge'),
        { opacity: 0, duration: 0.25 },
        0,
      )
      .to(panel, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.5, ease: 'power3.inOut' }, 0.15);
  }

  protected async logout(): Promise<void> {
    this.finishClosing(false);

    try {
      await this.authService.logout();
    } catch {
      // a revogação falhou (rede, servidor): a sessão local é encerrada mesmo assim
      this.authService.clearSession();
    }

    await this.router.navigateByUrl('/');
    this.toastService.show('Até breve.');
  }

  private async playOpening(): Promise<void> {
    const panel = this.menu()?.nativeElement;

    if (this.motion.reduced() || !panel) {
      return;
    }

    // o painel nasce fechado enquanto o GSAP chega (normalmente já está em cache)
    panel.style.clipPath = 'inset(0% 0% 100% 0%)';

    const gsap = await this.motion.gsap();

    if (!this.menuOpen()) {
      return;
    }

    // a cortina desce como a luz, o feixe acende e os links sobem das suas linhas
    this.timeline?.kill();
    this.timeline = gsap
      .timeline({ defaults: { ease: 'expo.out' } })
      .fromTo(
        panel,
        { clipPath: 'inset(0% 0% 100% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.75, ease: 'power3.inOut' },
      )
      .fromTo(
        panel.querySelector('.menu__beam'),
        { opacity: 0, scaleY: 0.4 },
        { opacity: 1, scaleY: 1, duration: 1.4 },
        0.3,
      )
      .fromTo(
        panel.querySelector('.menu__pool'),
        { opacity: 0 },
        { opacity: 1, duration: 1.2 },
        0.7,
      )
      // o símbolo fica apagado como no CSS: só acende até a opacidade dele
      .from(panel.querySelector('.menu__symbol'), { opacity: 0, y: 16, duration: 1.2 }, 0.8)
      .fromTo(
        panel.querySelectorAll('.mask-line > span'),
        { yPercent: 110 },
        { yPercent: 0, duration: 1, stagger: 0.07 },
        0.4,
      )
      .fromTo(
        panel.querySelectorAll('.menu__account > *, .menu__concierge'),
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.8, stagger: 0.05 },
        0.7,
      );
  }

  private finishClosing(restoreFocus: boolean): void {
    this.timeline?.kill();
    this.timeline = null;
    this.menuOpen.set(false);
    this.motion.lockScroll(false);

    if (restoreFocus) {
      // devolve o foco para o botão que abriu o menu
      afterNextRender(() => this.trigger()?.nativeElement.focus(), { injector: this.injector });
    }
  }
}
