import { Component, input } from '@angular/core';
import { RevealDirective } from '../motion/reveal.directive';

/** Título de página das telas calmas: Bodoni sobe da linha de máscara e o filete dourado se desenha. */
@Component({
  selector: 'am-page-heading',
  imports: [RevealDirective],
  template: `
    <header class="page-heading" amReveal="title">
      <h1 class="page-title">
        <span class="mask-line"
          ><span>{{ text() }}</span></span
        >
      </h1>
      <span class="gold-rule" aria-hidden="true"></span>

      @if (lead(); as leadText) {
        <p class="page-lead">{{ leadText }}</p>
      }
      <ng-content />
    </header>
  `,
  styles: `
    :host {
      display: block;
    }

    .page-lead {
      margin-top: var(--space-m);
    }
  `,
})
export class PageHeadingComponent {
  readonly text = input.required<string>();
  readonly lead = input<string | null>(null);
}
