import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  viewChildren,
} from '@angular/core';
import { ProductSpec } from '../catalog/catalog.models';
import { MotionService } from '../core/motion/motion.service';
import { formatSpecNumber, parseSpecValue } from './spec-value';

const COUNT_MS = 1600;
const STAGGER_MS = 110;

/** Faixa azul com os números do veículo em dourado; os números contam até o valor ao entrar na tela. */
@Component({
  selector: 'am-spec-band',
  template: `
    <dl class="spec-band" [class.spec-band--waiting]="waiting">
      @for (spec of parsed(); track spec.label; let index = $index) {
        <div class="spec-band__item" [style.--index]="index">
          <dd
            class="spec-band__value gold-text"
            [class.spec-band__value--text]="!spec.value.number"
          >
            @if (spec.value.number; as number) {
              <span
                #count
                class="spec-band__number"
                [attr.data-amount]="spec.value.amount"
                [attr.data-decimals]="spec.value.decimals"
                [attr.data-grouped]="number.includes('.')"
                >{{ number }}</span
              >
              @if (spec.value.unit && !spec.value.longUnit) {
                <span class="spec-band__unit">{{ ' ' + spec.value.unit }}</span>
              }
            } @else {
              {{ spec.value.unit }}
            }
          </dd>
          @if (spec.value.number && spec.value.longUnit) {
            <dd class="spec-band__detail">{{ spec.value.unit }}</dd>
          }
          <dt class="spec-band__label">{{ spec.label }}</dt>
        </div>
      }
    </dl>
  `,
  styles: `
    :host {
      display: block;
    }

    // a faixa azul é um segundo palco: um feixe largo desce do filete dourado de cima
    .spec-band {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
      margin: 0;
      padding: 0 var(--gutter);
      border-block: 1px solid var(--hairline-strong);
      background:
        radial-gradient(60% 120% at 50% 0%, rgb(250 250 250 / 0.06), transparent 70%), var(--deep);
    }

    .spec-band__item {
      display: flex;
      flex-direction: column;
      gap: var(--space-2xs);
      padding: var(--space-xl) var(--space-m);
      border-right: 1px solid var(--hairline);

      &:last-child {
        border-right: 0;
      }
    }

    .spec-band__value {
      order: 1;
      margin: 0;
      font-family: var(--font-display);
      font-size: var(--step-4);
      font-variant-numeric: lining-nums tabular-nums;
      line-height: 1;
      letter-spacing: -0.02em;
      white-space: nowrap;
    }

    .spec-band__unit {
      font-size: 0.42em;
      letter-spacing: 0.02em;
    }

    // valores sem número (como a motorização) ficam em Bodoni menor, sem dourado chapado
    .spec-band__value--text {
      font-size: var(--step-2);
      white-space: normal;
      line-height: 1.25;
      letter-spacing: 0;
    }

    .spec-band__detail {
      order: 2;
      margin: 0;
      color: var(--paper);
      font-family: var(--font-display);
      font-size: var(--step-1);
      line-height: 1.3;
    }

    .spec-band__label {
      order: 3;
      margin-top: var(--space-2xs);
      color: var(--paper-muted);
      font-family: var(--font-text);
      font-size: var(--step--1);
      letter-spacing: 0.06em;
    }

    // cada item chega um pouco depois do anterior quando a faixa entra na tela
    .spec-band--waiting .spec-band__item {
      opacity: 0;
      transform: translateY(1.5rem);
    }

    .spec-band__item {
      transition:
        opacity var(--dur-4) var(--ease-out),
        transform var(--dur-4) var(--ease-out);
      transition-delay: calc(var(--index) * 110ms);
    }

    // no celular vira 2x2 e passa para novas linhas além de 4 itens
    @media (max-width: 640px) {
      .spec-band {
        grid-template-columns: repeat(2, 1fr);
        padding: 0;
      }

      .spec-band__item {
        padding: var(--space-l) var(--space-s);
        border-bottom: 1px solid var(--hairline);

        &:nth-child(2n) {
          border-right: 0;
        }
      }

      .spec-band__value {
        font-size: var(--step-3);
      }

      .spec-band__value--text {
        font-size: var(--step-1);
      }
    }
  `,
})
export class SpecBandComponent {
  readonly specs = input.required<ProductSpec[]>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly motion = inject(MotionService);
  private readonly counters = viewChildren<ElementRef<HTMLElement>>('count');

  protected readonly parsed = computed(() =>
    this.specs().map((spec) => ({ label: spec.label, value: parseSpecValue(spec.value) })),
  );

  // só espera a entrada quando há observer e movimento; senão os números já nascem prontos
  protected waiting = false;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const canAnimate = !this.motion.reduced() && typeof IntersectionObserver !== 'undefined';

    if (!canAnimate) {
      return;
    }

    this.waiting = true;

    afterNextRender(() => {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            this.arrive(destroyRef);
          }
        },
        { rootMargin: '0px 0px -12% 0px' },
      );

      observer.observe(this.host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  // os itens sobem e cada número conta do zero até o valor, com a mesma desaceleração da luz
  private arrive(destroyRef: DestroyRef): void {
    this.waiting = false;
    this.host.querySelector('.spec-band')?.classList.remove('spec-band--waiting');

    const counters = this.counters().map((counter) => counter.nativeElement);
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      let running = false;

      counters.forEach((element, index) => {
        const elapsed = now - start - index * STAGGER_MS;
        const progress = Math.min(Math.max(elapsed / COUNT_MS, 0), 1);
        const eased = 1 - Math.pow(2, -10 * progress);
        const amount = Number(element.dataset['amount']);
        const decimals = Number(element.dataset['decimals']);
        const grouped = element.dataset['grouped'] === 'true';

        element.textContent = formatSpecNumber(
          progress === 1 ? amount : amount * eased,
          decimals,
          grouped,
        );
        running ||= progress < 1;
      });

      frame = running ? requestAnimationFrame(tick) : 0;
    };

    frame = requestAnimationFrame(tick);
    destroyRef.onDestroy(() => cancelAnimationFrame(frame));
  }
}
