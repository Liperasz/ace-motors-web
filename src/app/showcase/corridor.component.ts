import { CurrencyPipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { gsap } from 'gsap';
import { Product } from '../catalog/catalog.models';
import { coverOf } from '../catalog/product.service';
import { MotionService } from '../core/motion/motion.service';
import { StageComponent } from '../shared/stage/stage.component';

const BRAND_PREFIX = /^Ace\s+/i;
const MOBILE_QUERY = '(max-width: 767px)';

// cada vaga ocupa 34% da tela; o veículo atual cresce até ~42% e os vizinhos encolhem até ~26%
const SLOT_WIDTH_PERCENT = 34;
const MOVE_SECONDS = 0.8;
const DRAG_THRESHOLD_PX = 60;
const WHEEL_THRESHOLD = 20;
const WHEEL_LOCK_MS = 600;

/** Corredor de galeria: um veículo em destaque no centro e os vizinhos menores e apagados. */
@Component({
  selector: 'am-corridor',
  imports: [StageComponent, RouterLink, CurrencyPipe],
  templateUrl: './corridor.component.html',
  styleUrl: './corridor.component.scss',
})
export class CorridorComponent {
  readonly items = input.required<Product[]>();
  readonly index = model(0);

  /** Veículo cujo palco acende na abertura. */
  readonly introIndex = input(0);

  private readonly motion = inject(MotionService);
  private readonly viewport = viewChild<ElementRef<HTMLElement>>('viewport');
  private readonly track = viewChild<ElementRef<HTMLElement>>('track');

  protected readonly current = computed(() => this.items()[this.index()]);
  protected readonly slotWidth = computed(() => 100 / this.items().length);
  protected readonly trackWidth = computed(() => this.items().length * SLOT_WIDTH_PERCENT);

  private mobile = false;
  private placed = false;
  private dragStartX: number | null = null;
  private wheelLocked = false;

  constructor() {
    this.watchViewportSize();

    effect(() => this.moveTo(this.index()));
  }

  protected shortName(product: Product): string {
    return product.name.replace(BRAND_PREFIX, '');
  }

  protected cover(product: Product): string | null {
    return coverOf(product);
  }

  protected step(direction: number): void {
    this.go(this.index() + direction);
  }

  protected go(target: number): void {
    const clamped = Math.min(Math.max(target, 0), this.items().length - 1);

    if (clamped !== this.index()) {
      this.index.set(clamped);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    const directions: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
    const direction = directions[event.key];

    if (direction === undefined) {
      return;
    }

    event.preventDefault();
    this.step(direction);
  }

  protected onPointerDown(event: PointerEvent): void {
    this.dragStartX = event.clientX;
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.dragStartX === null || this.mobile) {
      return;
    }

    const distance = event.clientX - this.dragStartX;

    this.dragStartX = null;

    if (Math.abs(distance) >= DRAG_THRESHOLD_PX) {
      this.step(distance < 0 ? 1 : -1);
    }
  }

  protected onWheel(event: WheelEvent): void {
    const isHorizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);

    if (this.mobile || !isHorizontal || Math.abs(event.deltaX) < WHEEL_THRESHOLD) {
      return;
    }

    event.preventDefault();

    // uma rolagem inercial dispara vários eventos; avança só um veículo por gesto
    if (this.wheelLocked) {
      return;
    }

    this.wheelLocked = true;
    setTimeout(() => (this.wheelLocked = false), WHEEL_LOCK_MS);
    this.step(event.deltaX > 0 ? 1 : -1);
  }

  // no celular o corredor é uma faixa com scroll-snap: o índice acompanha a rolagem
  protected onScroll(): void {
    const viewport = this.viewport()?.nativeElement;

    if (!this.mobile || !viewport || viewport.clientWidth === 0) {
      return;
    }

    this.go(Math.round(viewport.scrollLeft / viewport.clientWidth));
  }

  private moveTo(index: number): void {
    const track = this.track()?.nativeElement;
    const viewport = this.viewport()?.nativeElement;
    const reduced = this.motion.reduced();
    const slotCount = this.items().length;

    if (!track || !viewport || slotCount === 0) {
      return;
    }

    if (this.mobile) {
      gsap.set(track, { clearProps: 'transform' });
      this.scrollToSlot(viewport, index);
      this.placed = false;

      return;
    }

    // centraliza a vaga atual: metade da tela menos a distância até o centro da vaga, em % da faixa
    const centerOffset = 50 - (index + 0.5) * SLOT_WIDTH_PERCENT;
    const xPercent = (centerOffset / (slotCount * SLOT_WIDTH_PERCENT)) * 100;

    if (!this.placed || reduced) {
      gsap.set(track, { xPercent });
    } else {
      gsap.to(track, { xPercent, duration: MOVE_SECONDS, ease: 'power3.out', overwrite: true });
    }

    this.placed = true;
  }

  private scrollToSlot(viewport: HTMLElement, index: number): void {
    const target = index * viewport.clientWidth;

    if (Math.abs(viewport.scrollLeft - target) > 1) {
      viewport.scrollTo({ left: target, behavior: this.motion.reduced() ? 'auto' : 'smooth' });
    }
  }

  private watchViewportSize(): void {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const query = window.matchMedia(MOBILE_QUERY);
    const onChange = (event: { matches: boolean }) => {
      this.mobile = event.matches;
      this.placed = false;
      this.moveTo(this.index());
    };

    this.mobile = query.matches;
    query.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', onChange));
  }
}
