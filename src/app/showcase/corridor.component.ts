import { CurrencyPipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { imageUrl } from '../core/api/api-url';
import { Product } from '../catalog/catalog.models';
import { coverOf } from '../catalog/product.service';
import { MotionService } from '../core/motion/motion.service';
import { Letter, splitLetters } from '../shared/motion/letters';
import { markVehicleMorph } from '../shared/motion/vehicle-morph';
import {
  CorridorSpring,
  clampIndex,
  dragPosition,
  slotLook,
  stepSpring,
  throwTarget,
  WHEEL_QUIET_MS,
  WheelGate,
  wheelStep,
} from './corridor-motion';

const BRAND_PREFIX = /^Ace\s+/i;
const COMPACT_WIDTH = 768;

// distância entre vagas, em fração da largura do palco
const SPACING_WIDE = 0.37;
const SPACING_COMPACT = 0.74;

// o arrasto só começa depois desta folga, para um toque continuar sendo um clique
const DRAG_SLOP_PX = 6;
const WHEEL_SETTLE_MS = 140;
const INTRO_MS = 3200;
const HIDDEN_DISTANCE = 3.2;

// a abertura completa roda uma vez por visita; nas voltas à home só o nome sobe
let introPlayed = false;

interface Drag {
  pointerId: number;
  startX: number;
  startPosition: number;
  lastX: number;
  lastTime: number;
  velocity: number;
  moved: boolean;
}

/** Corredor de galeria: o veículo em destaque sob o feixe fixo e os vizinhos menores e apagados. */
@Component({
  selector: 'am-corridor',
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './corridor.component.html',
  styleUrl: './corridor.component.scss',
  host: {
    '[class.corridor-host--intro]': 'intro()',
  },
})
export class CorridorComponent {
  readonly items = input.required<Product[]>();
  readonly index = model(0);

  /** Veículo em que o corredor abre (a abertura acende a luz sobre ele). */
  readonly introIndex = input(0);

  private readonly motion = inject(MotionService);
  private readonly router = inject(Router);
  private readonly viewport = viewChild<ElementRef<HTMLElement>>('viewport');
  private readonly bays = viewChild<ElementRef<HTMLElement>>('bays');
  private readonly beam = viewChild<ElementRef<HTMLElement>>('beam');
  private readonly progress = viewChild<ElementRef<HTMLElement>>('progress');
  private readonly slots = viewChildren<ElementRef<HTMLElement>>('slot');

  protected readonly current = computed(() => this.items()[this.index()]);
  protected readonly intro = signal(!introPlayed && !this.motion.reduced());

  private readonly spring: CorridorSpring = { position: 0, velocity: 0 };
  private target = 0;
  private placed = false;
  private width = 0;
  private compact = false;
  private frame = 0;
  private lastFrameTime = 0;
  private drag: Drag | null = null;
  private suppressClick = false;
  private wheelTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly wheelGate: WheelGate = { accumulated: 0, locked: false };
  private wheelQuietTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    const destroyRef = inject(DestroyRef);

    // o índice pode mudar de fora (trilho de categorias): o corredor viaja até ele
    effect(() => {
      const index = this.index();

      // a primeira leitura só posiciona o corredor sobre o veículo de abertura, sem viagem
      if (!this.placed) {
        this.placed = true;
        this.spring.position = index;
        this.target = index;

        return;
      }

      if (this.drag === null && index !== Math.round(this.target)) {
        this.intro.set(false);
        this.travelTo(index);
      }
    });

    afterNextRender(() => {
      this.observeSize(destroyRef);
      this.render();

      if (this.intro()) {
        introPlayed = true;

        const timer = setTimeout(() => this.intro.set(false), INTRO_MS);

        destroyRef.onDestroy(() => clearTimeout(timer));
      }
    });

    destroyRef.onDestroy(() => {
      cancelAnimationFrame(this.frame);
      clearTimeout(this.wheelTimer);
      clearTimeout(this.wheelQuietTimer);
    });
  }

  protected shortName(product: Product): string {
    return product.name.replace(BRAND_PREFIX, '');
  }

  /** Palavras do nome, cada uma com as suas letras (as letras sobem da máscara uma a uma). */
  protected words(product: Product): Letter[][] {
    return splitLetters(this.shortName(product));
  }

  protected vehicleUrl(product: Product): string | null {
    return imageUrl(coverOf(product));
  }

  protected markMorph(): void {
    markVehicleMorph();
  }

  protected step(direction: number): void {
    this.go(this.index() + direction);
  }

  protected go(target: number): void {
    const clamped = clampIndex(target, this.items().length);

    this.intro.set(false);

    if (clamped !== this.index()) {
      this.index.set(clamped);
    }

    this.travelTo(clamped);
  }

  protected onSlotClick(position: number, product: Product): void {
    if (this.suppressClick) {
      return;
    }

    if (position === this.index()) {
      markVehicleMorph();
      void this.router.navigate(['/colecao', product.id]);

      return;
    }

    this.go(position);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const last = this.items().length - 1;
    const targets: Record<string, number> = {
      ArrowRight: this.index() + 1,
      ArrowLeft: this.index() - 1,
      Home: 0,
      End: last,
    };
    const target = targets[event.key];

    if (target === undefined) {
      return;
    }

    event.preventDefault();
    this.go(target);
  }

  protected onPointerDown(event: PointerEvent): void {
    const interactive = (event.target as HTMLElement).closest('button, a');

    if (event.button !== 0 || interactive || this.width === 0) {
      return;
    }

    this.drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startPosition: this.spring.position,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      moved: false,
    };
    this.suppressClick = false;
  }

  protected onPointerMove(event: PointerEvent): void {
    const drag = this.drag;

    if (drag === null || event.pointerId !== drag.pointerId) {
      return;
    }

    const distance = event.clientX - drag.startX;

    if (!drag.moved && Math.abs(distance) < DRAG_SLOP_PX) {
      return;
    }

    if (!drag.moved) {
      drag.moved = true;
      this.intro.set(false);
      this.viewport()?.nativeElement.setPointerCapture(event.pointerId);
    }

    // velocidade suavizada, em vagas por segundo, para a inércia na hora de soltar
    const spacing = this.spacing();
    const elapsed = Math.max(event.timeStamp - drag.lastTime, 1) / 1000;
    const instant = -(event.clientX - drag.lastX) / spacing / elapsed;

    drag.velocity = drag.velocity * 0.6 + instant * 0.4;
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;

    const count = this.items().length;
    const raw = drag.startPosition - distance / spacing;

    this.spring.position = dragPosition(raw, count);
    this.spring.velocity = 0;
    this.target = this.spring.position;
    this.followPosition();
    this.render();
  }

  protected onPointerUp(event: PointerEvent): void {
    const drag = this.drag;

    if (drag === null || event.pointerId !== drag.pointerId) {
      return;
    }

    this.drag = null;

    if (!drag.moved) {
      return;
    }

    // o clique que vem logo depois de um arrasto não deve abrir nada
    this.suppressClick = true;
    setTimeout(() => (this.suppressClick = false));

    const count = this.items().length;
    const target = throwTarget(
      this.spring.position,
      drag.velocity,
      Math.round(drag.startPosition),
      count,
    );

    this.spring.velocity = drag.velocity;
    this.index.set(target);
    this.travelTo(target);
  }

  protected onWheel(event: WheelEvent): void {
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);

    if (this.width === 0) {
      return;
    }

    if (!horizontal) {
      this.onVerticalWheel(event);

      return;
    }

    event.preventDefault();
    this.intro.set(false);

    // o trackpad empurra o corredor aos poucos; quando o gesto para, ele assenta na vaga mais próxima
    const count = this.items().length;
    const pushed = dragPosition(this.target + event.deltaX / this.spacing(), count);

    this.target = pushed;
    this.index.set(clampIndex(Math.round(pushed), count));
    this.animate();

    clearTimeout(this.wheelTimer);
    this.wheelTimer = setTimeout(() => this.travelTo(this.index()), WHEEL_SETTLE_MS);
  }

  // roda do mouse: um veículo por gesto; nas pontas o evento segue para a página rolar
  private onVerticalWheel(event: WheelEvent): void {
    const count = this.items().length;
    const outcome = wheelStep(this.wheelGate, event.deltaY, this.index(), count);

    if (!outcome.consume) {
      return;
    }

    event.preventDefault();

    // a trava só solta quando a roda fica quieta, então uma rajada vira um só passo
    clearTimeout(this.wheelQuietTimer);
    this.wheelQuietTimer = setTimeout(() => {
      this.wheelGate.locked = false;
      this.wheelGate.accumulated = 0;
    }, WHEEL_QUIET_MS);

    if (outcome.step !== 0) {
      this.step(outcome.step);
    }
  }

  private travelTo(index: number): void {
    this.target = index;

    if (this.motion.reduced() || this.width === 0) {
      this.spring.position = index;
      this.spring.velocity = 0;
      this.render();

      return;
    }

    this.animate();
  }

  private animate(): void {
    if (this.frame !== 0) {
      return;
    }

    this.lastFrameTime = performance.now();
    this.frame = requestAnimationFrame((time) => this.tick(time));
  }

  private tick(time: number): void {
    const seconds = Math.min((time - this.lastFrameTime) / 1000, 0.064);
    const settled = stepSpring(this.spring, this.target, seconds);

    this.lastFrameTime = time;
    this.render();
    this.frame = settled ? 0 : requestAnimationFrame((next) => this.tick(next));
  }

  // durante o arrasto o destaque acompanha o veículo mais perto do centro
  private followPosition(): void {
    const nearest = clampIndex(Math.round(this.spring.position), this.items().length);

    if (nearest !== this.index()) {
      this.index.set(nearest);
    }
  }

  private spacing(): number {
    return this.width * (this.compact ? SPACING_COMPACT : SPACING_WIDE);
  }

  /** Escreve a posição atual direto no DOM (só transform e opacidade, sem passar pelo Angular). */
  private render(): void {
    const position = this.spring.position;
    const spacing = this.spacing();

    this.slots().forEach((slot, index) => {
      const element = slot.nativeElement;
      const distance = index - position;

      if (Math.abs(distance) > HIDDEN_DISTANCE) {
        element.style.visibility = 'hidden';

        return;
      }

      const look = slotLook(distance, this.compact);
      const lift = look.lift * element.offsetHeight;

      element.style.visibility = '';
      element.style.transform = `translate3d(${distance * spacing}px, ${-lift}px, 0) scale(${look.scale})`;
      element.style.opacity = String(look.opacity);
      element.style.setProperty('--near', look.near.toFixed(3));
    });

    // o feixe fica fixo e enfraquece no meio da viagem, entre um veículo e outro
    const between = Math.abs(position - Math.round(position));
    const beam = this.beam()?.nativeElement;

    if (beam) {
      beam.style.opacity = String(1 - between * 0.9);
    }

    // as colunas do fundo andam mais devagar que os veículos: é isso que dá profundidade
    const bays = this.bays()?.nativeElement;

    if (bays) {
      const period = bays.offsetWidth / 5 || 1;
      const offset = (((-position * spacing * 0.32) % period) + period) % period;

      bays.style.transform = `translate3d(${offset - period}px, 0, 0)`;
    }

    const progress = this.progress()?.nativeElement;
    const last = Math.max(this.items().length - 1, 1);

    if (progress) {
      progress.style.transform = `scaleX(${Math.min(Math.max(position / last, 0), 1)})`;
    }
  }

  private observeSize(destroyRef: DestroyRef): void {
    const viewport = this.viewport()?.nativeElement;

    if (!viewport || typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(() => {
      this.width = viewport.clientWidth;
      this.compact = window.innerWidth < COMPACT_WIDTH;
      this.render();
    });

    observer.observe(viewport);
    destroyRef.onDestroy(() => observer.disconnect());
  }
}
