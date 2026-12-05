import {
  Component,
  ElementRef,
  afterRenderEffect,
  input,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { CorridorSection } from './corridor';

/** Trilho de categorias: cada item leva ao primeiro veículo da seção; o filete dourado desliza até o ativo. */
@Component({
  selector: 'am-category-rail',
  host: { '(window:resize)': 'resized.update((count) => count + 1)' },
  template: `
    <nav #rail class="rail" aria-label="Tipos de veículo">
      @for (section of sections(); track section.type.id; let index = $index) {
        <button
          #item
          type="button"
          class="rail__item"
          [attr.aria-current]="index === activeIndex() ? 'true' : null"
          (click)="select.emit(section.startIndex)"
        >
          {{ section.type.name }}
        </button>
      }

      <span
        class="rail__marker"
        aria-hidden="true"
        [style.width.px]="marker().width"
        [style.transform]="'translateX(' + marker().left + 'px)'"
      ></span>
    </nav>
  `,
  styles: `
    :host {
      display: block;
      background: linear-gradient(
        to bottom,
        var(--deep),
        color-mix(in srgb, var(--deep) 70%, var(--ink))
      );
    }

    .rail {
      position: relative;
      display: flex;
      justify-content: center;
      gap: clamp(1.5rem, 1rem + 2vw, 3.25rem);
      padding: var(--space-s) var(--gutter) calc(var(--space-s) + 0.25rem);
      overflow-x: auto;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    .rail__item {
      flex: none;
      position: relative;
      padding: 0.5rem 0;
      border: 0;
      background: none;
      color: var(--paper-muted);
      font: inherit;
      font-size: var(--step--1);
      letter-spacing: 0.04em;
      white-space: nowrap;
      cursor: pointer;
      transition: color var(--dur-2) var(--ease-out);

      &:hover,
      &[aria-current='true'] {
        color: var(--paper);
      }

      &:focus-visible {
        outline: 1px solid var(--gold-line);
        outline-offset: 0.25rem;
      }
    }

    // um só filete percorre o trilho até a seção ativa
    .rail__marker {
      position: absolute;
      bottom: calc(var(--space-s) + 0.25rem);
      left: 0;
      height: 1px;
      background: var(--gold);
      transition:
        transform var(--dur-3) var(--ease-in-out),
        width var(--dur-3) var(--ease-in-out);
      pointer-events: none;
    }

    // no celular o trilho rola de lado e começa pela esquerda
    @media (max-width: 767px) {
      .rail {
        justify-content: flex-start;
        mask-image: linear-gradient(
          90deg,
          transparent,
          #000 var(--gutter),
          #000 calc(100% - var(--gutter)),
          transparent
        );
      }
    }
  `,
})
export class CategoryRailComponent {
  readonly sections = input.required<CorridorSection[]>();
  readonly activeIndex = input(0);
  readonly select = output<number>();

  private readonly rail = viewChild<ElementRef<HTMLElement>>('rail');
  private readonly items = viewChildren<ElementRef<HTMLButtonElement>>('item');

  protected readonly marker = signal({ left: 0, width: 0 });
  protected readonly resized = signal(0);

  constructor() {
    // mede o item ativo depois de cada render e leva o filete (e a rolagem do trilho) até ele
    afterRenderEffect({
      read: () => {
        this.resized();

        const active = this.items()[this.activeIndex()]?.nativeElement;
        const rail = this.rail()?.nativeElement;

        if (!active || !rail) {
          return;
        }

        this.marker.set({ left: active.offsetLeft, width: active.offsetWidth });

        const overflow = rail.scrollWidth > rail.clientWidth;
        const outside =
          active.offsetLeft < rail.scrollLeft ||
          active.offsetLeft + active.offsetWidth > rail.scrollLeft + rail.clientWidth;

        if (overflow && outside) {
          rail.scrollTo({
            left: active.offsetLeft - rail.clientWidth / 2 + active.offsetWidth / 2,
          });
        }
      },
    });
  }
}
