import { Component, input } from '@angular/core';
import { ProductSpec } from '../catalog/catalog.models';

/** Faixa azul com os números do veículo em dourado. */
@Component({
  selector: 'am-spec-band',
  template: `
    <dl class="spec-band">
      @for (spec of specs(); track spec.label) {
        <div class="spec-band__item">
          <dd class="spec-band__value gold-text">{{ spec.value }}</dd>
          <dt class="spec-band__label">{{ spec.label }}</dt>
        </div>
      }
    </dl>
  `,
  styles: `
    :host {
      display: block;
    }

    .spec-band {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr));
      margin: 0;
      background: var(--deep);
      border-block: 1px solid var(--gold-line);
    }

    .spec-band__item {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      padding: 1.5rem;
      border-right: 1px solid rgba(207, 174, 94, 0.25);

      &:last-child {
        border-right: 0;
      }
    }

    .spec-band__value {
      order: 1;
      margin: 0;
      font-family: var(--font-display);
      font-size: 32px;
      line-height: 1.15;
    }

    .spec-band__label {
      order: 2;
      font-family: var(--font-text);
      font-size: 12px;
      opacity: 0.6;
    }

    // no celular vira 2x2 e passa para novas linhas além de 4 itens
    @media (max-width: 640px) {
      .spec-band {
        grid-template-columns: repeat(2, 1fr);
      }

      .spec-band__item {
        border-bottom: 1px solid rgba(207, 174, 94, 0.25);
      }
    }
  `,
})
export class SpecBandComponent {
  readonly specs = input.required<ProductSpec[]>();
}
