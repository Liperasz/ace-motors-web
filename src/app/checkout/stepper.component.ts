import { Component, input } from '@angular/core';

/** Indicador numerado das etapas de um fluxo; `current` é o índice (a partir de 0) da etapa atual. */
@Component({
  selector: 'am-stepper',
  template: `
    <ol class="stepper" aria-label="Etapas da compra">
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
    .stepper {
      display: flex;
      gap: 1.5rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .stepper__step {
      display: flex;
      gap: 0.5rem;
      align-items: center;
      font-size: var(--step--1);
      opacity: 0.55;
    }

    .stepper__step--current,
    .stepper__step--done {
      opacity: 1;
    }

    .stepper__mark {
      display: inline-grid;
      place-items: center;
      width: 1.75rem;
      height: 1.75rem;
      border: 1px solid color-mix(in srgb, var(--gold-line) 50%, transparent);
      border-radius: 50%;
    }

    .stepper__step--current .stepper__mark {
      border-color: var(--paper);
      color: var(--paper);
    }

    .stepper__check {
      color: var(--gold-line);
    }

    @media (max-width: 767px) {
      .stepper {
        gap: 0.75rem;
      }

      .stepper__step:not(.stepper__step--current) .stepper__label {
        display: none;
      }
    }
  `,
})
export class StepperComponent {
  readonly steps = input.required<string[]>();
  readonly current = input.required<number>();
}
