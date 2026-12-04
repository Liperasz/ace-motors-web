import { Component, input, output } from '@angular/core';
import { CorridorSection } from './corridor';

/** Trilho de categorias: cada item leva ao primeiro veículo da seção. */
@Component({
  selector: 'am-category-rail',
  template: `
    <nav class="rail" aria-label="Tipos de veículo">
      @for (section of sections(); track section.type.id; let index = $index) {
        <button
          type="button"
          class="rail__item"
          [attr.aria-current]="index === activeIndex() ? 'true' : null"
          (click)="select.emit(section.startIndex)"
        >
          {{ section.type.name }}
        </button>
      }
    </nav>
  `,
  styles: `
    .rail {
      display: flex;
      gap: 28px;
      padding: 18px clamp(1rem, 4vw, 2.25rem) 24px;
      overflow-x: auto;
      background: var(--deep);
      border-top: 1px solid color-mix(in srgb, var(--gold-line) 50%, transparent);
      scrollbar-width: none;
    }

    .rail__item {
      flex: none;
      padding: 0 0 4px;
      border: 0;
      border-bottom: 1px solid transparent;
      background: none;
      color: inherit;
      font: inherit;
      font-size: 14px;
      white-space: nowrap;
      opacity: 0.55;
      cursor: pointer;
      transition: opacity 0.2s;

      &:hover,
      &[aria-current='true'] {
        opacity: 1;
      }

      &[aria-current='true'] {
        border-bottom-color: var(--gold-line);
      }
    }
  `,
})
export class CategoryRailComponent {
  readonly sections = input.required<CorridorSection[]>();
  readonly activeIndex = input(0);
  readonly select = output<number>();
}
