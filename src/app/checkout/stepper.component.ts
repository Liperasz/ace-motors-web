import { Component, computed, input } from '@angular/core';

/** Indicador numerado das etapas de um fluxo; `current` é o índice (a partir de 0) da etapa atual. */
@Component({
  selector: 'am-stepper',
  template: `
    <ol class="stepper" aria-label="Etapas da compra" [style.--progress]="progress()">
      @for (step of steps(); track step; let index = $index) {
        <li
          class="stepper__step"
          [class.stepper__step--current]="index === current()"
          [class.stepper__step--done]="index < current()"
          [attr.aria-current]="index === current() ? 'step' : null"
        >
          <span class="stepper__mark" aria-hidden="true">
            @if (index < current()) {
              <span class="stepper__check">✓</span>
            } @else {
              {{ index + 1 }}
            }
          </span>

          <span class="stepper__label">{{ step }}</span>
        </li>
      }
    </ol>
  `,
  styles: `
    // o trilho dourado cresce até a etapa atual
    .stepper {
      position: relative;
      display: grid;
      grid-auto-columns: minmax(0, 1fr);
      grid-auto-flow: column;
      margin: 0;
      padding: 0;
      list-style: none;

      &::before,
      &::after {
        content: '';
        position: absolute;
        top: 1.125rem;
        left: 1.125rem;
        right: calc(100% / var(--count, 4) - 1.125rem);
        height: 1px;
        background: var(--hairline);
      }

      &::after {
        background: var(--gold-line);
        transform: scaleX(var(--progress, 0));
        transform-origin: left center;
        transition: transform var(--dur-4) var(--ease-out);
      }
    }

    .stepper__step {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      gap: var(--space-2xs);
      align-items: flex-start;
      color: var(--paper-muted);
      font-size: var(--step--1);
      letter-spacing: 0.03em;
      transition: color var(--dur-2) var(--ease-out);
    }

    .stepper__step--current,
    .stepper__step--done {
      color: var(--paper);
    }

    .stepper__mark {
      display: inline-grid;
      place-items: center;
      width: 2.25rem;
      height: 2.25rem;
      border: 1px solid var(--hairline-strong);
      border-radius: 50%;
      background: var(--ink);
      font-family: var(--font-display);
      font-size: var(--step-0);
      transition:
        border-color var(--dur-2) var(--ease-out),
        background-color var(--dur-2) var(--ease-out);
    }

    .stepper__step--current .stepper__mark {
      border-color: var(--gold-line);
      background: var(--deep);
      box-shadow: 0 0 0 0.3rem rgb(207 174 94 / 0.08);
    }

    .stepper__step--done .stepper__mark {
      border-color: var(--gold-line);
    }

    .stepper__check {
      color: var(--gold-line);
      font-family: var(--font-text);
    }

    @media (max-width: 479px) {
      .stepper__step:not(.stepper__step--current) .stepper__label {
        visibility: hidden;
      }
    }
  `,
  host: { '[style.--count]': 'steps().length' },
})
export class StepperComponent {
  readonly steps = input.required<string[]>();
  readonly current = input.required<number>();

  // fração do trilho entre a primeira e a última etapa
  protected readonly progress = computed(() => {
    const lastIndex = this.steps().length - 1;

    return lastIndex > 0 ? Math.min(1, this.current() / lastIndex) : 0;
  });
}
