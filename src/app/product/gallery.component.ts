import { Dialog, DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, computed, inject, input, signal } from '@angular/core';
import { imageUrl } from '../core/api/api-url';
import { ProductImage } from '../catalog/catalog.models';
import { RevealDirective } from '../shared/motion/reveal.directive';

interface ViewerData {
  images: ProductImage[];
  index: number;
  name: string;
}

// distância mínima de um deslize para trocar de imagem no toque
const SWIPE_PX = 50;

/** Visualizador em tela cheia: setas, deslize e miniaturas navegam; Esc fecha. */
@Component({
  selector: 'am-gallery-viewer',
  host: {
    '(document:keydown)': 'onKey($event)',
  },
  template: `
    <div
      class="viewer"
      [style.--direction]="direction()"
      (pointerdown)="onPointerDown($event)"
      (pointerup)="onPointerUp($event)"
    >
      <div class="viewer__top">
        <p class="viewer__count price" aria-live="polite">
          {{ index() + 1 }} <span class="viewer__of">/</span> {{ data.images.length }}
        </p>
        <button class="viewer__ring" type="button" aria-label="Fechar" (click)="close()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </div>

      <div class="viewer__stage">
        <button
          class="viewer__ring viewer__arrow"
          type="button"
          aria-label="Imagem anterior"
          (click)="step(-1)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg>
        </button>

        <div class="viewer__frame">
          @for (image of [current()]; track image.id) {
            <img
              class="viewer__image"
              animate.enter="viewer__image--enter"
              [src]="url(image)"
              [alt]="image.altText ?? data.name"
              draggable="false"
            />
          }
        </div>

        <button
          class="viewer__ring viewer__arrow"
          type="button"
          aria-label="Próxima imagem"
          (click)="step(1)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8" /></svg>
        </button>
      </div>

      <div class="viewer__thumbs">
        @for (image of data.images; track image.id; let position = $index) {
          <button
            class="viewer__thumb"
            type="button"
            [attr.aria-label]="'Imagem ' + (position + 1)"
            [attr.aria-current]="position === index() ? 'true' : null"
            (click)="show(position)"
          >
            <img [src]="url(image)" alt="" loading="lazy" draggable="false" />
          </button>
        }
      </div>
    </div>
  `,
  styles: `
    // o visualizador é um fundo escuro liso em tela cheia: as fotos trazem o próprio estúdio
    .viewer {
      display: grid;
      grid-template-rows: auto 1fr auto;
      gap: var(--space-s);
      width: 100vw;
      height: 100svh;
      padding: var(--space-s) var(--gutter) var(--space-m);
      background: rgb(12 12 12 / 0.97);
      color: var(--paper);
      touch-action: pan-y;
      animation: viewer-in var(--dur-3) var(--ease-out) both;
    }

    .viewer__top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .viewer__count {
      margin: 0;
      font-size: var(--step-1);
    }

    .viewer__of {
      color: var(--gold-line);
    }

    .viewer__stage {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      gap: var(--space-m);
      min-height: 0;
    }

    // a área da foto tem tamanho fixo, para a imagem medir a altura por ela e não passar das miniaturas
    .viewer__frame {
      display: grid;
      grid-template: minmax(0, 1fr) / minmax(0, 1fr);
      place-items: center;
      height: 100%;
      min-height: 0;
      overflow: hidden;
    }

    // a foto ampliada também fica na vitrine: passe-partout e filete abraçam a imagem, qualquer que seja a proporção
    .viewer__image {
      $out: calc(var(--frame-gap) + 1px);

      grid-area: 1 / 1;
      max-width: calc(100% - 2 * #{$out});
      max-height: calc(100% - 2 * #{$out});
      outline: 1px solid var(--frame-line);
      outline-offset: var(--frame-gap);
      box-shadow: 0 0 0 var(--frame-gap) var(--frame-mat);
      user-select: none;
    }

    .viewer__image--enter {
      animation: image-in var(--dur-3) var(--ease-out) both;
    }

    .viewer__ring {
      display: grid;
      place-items: center;
      width: 3.25rem;
      height: 3.25rem;
      padding: 0;
      border: 1px solid var(--hairline-strong);
      border-radius: 50%;
      background: transparent;
      color: inherit;
      cursor: pointer;
      transition: border-color var(--dur-2) var(--ease-out);

      svg {
        width: 1.125rem;
        height: 1.125rem;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.25;
      }

      &:hover {
        border-color: var(--gold-line);
      }
    }

    // miniaturas: a atual ganha o filete dourado embaixo
    .viewer__thumbs {
      display: flex;
      justify-content: center;
      gap: var(--space-xs);
      overflow-x: auto;
      scrollbar-width: none;
    }

    .viewer__thumb {
      position: relative;
      flex: none;
      width: 5.5rem;
      aspect-ratio: 3 / 2;
      padding: 0;
      border: 0;
      background: var(--ink-raised);
      opacity: 0.45;
      cursor: pointer;
      transition: opacity var(--dur-2) var(--ease-out);

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      &::after {
        content: '';
        position: absolute;
        right: 0;
        bottom: -0.375rem;
        left: 0;
        height: 1px;
        background: var(--gold-line);
        transform: scaleX(0);
        transition: transform var(--dur-3) var(--ease-out);
      }

      &:hover {
        opacity: 0.8;
      }

      &[aria-current='true'] {
        opacity: 1;

        &::after {
          transform: none;
        }
      }
    }

    @keyframes viewer-in {
      from {
        opacity: 0;
      }
    }

    @keyframes image-in {
      from {
        opacity: 0;
        transform: translateX(calc(var(--direction, 1) * 2.5rem)) scale(0.985);
      }
    }

    // no celular as setas saem: o deslize e as miniaturas bastam
    @media (max-width: 767px) {
      .viewer__arrow {
        display: none;
      }

      .viewer__stage {
        grid-template-columns: 1fr;
      }

      .viewer__thumb {
        width: 4rem;
      }
    }
  `,
})
export class GalleryViewerComponent {
  protected readonly data = inject<ViewerData>(DIALOG_DATA);
  private readonly dialogRef = inject(DialogRef);

  protected readonly index = signal(this.data.index);
  protected readonly direction = signal(1);
  protected readonly current = computed(() => this.data.images[this.index()]);

  private swipeStartX: number | null = null;

  protected url(image: ProductImage): string | null {
    return imageUrl(image.url);
  }

  protected close(): void {
    this.dialogRef.close();
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight') {
      this.step(1);
    }

    if (event.key === 'ArrowLeft') {
      this.step(-1);
    }
  }

  protected step(direction: number): void {
    const count = this.data.images.length;

    this.direction.set(direction);
    this.index.update((index) => (index + direction + count) % count);
  }

  protected show(position: number): void {
    if (position === this.index()) {
      return;
    }

    this.direction.set(position > this.index() ? 1 : -1);
    this.index.set(position);
  }

  protected onPointerDown(event: PointerEvent): void {
    this.swipeStartX = event.pointerType === 'mouse' ? null : event.clientX;
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.swipeStartX === null) {
      return;
    }

    const distance = event.clientX - this.swipeStartX;

    this.swipeStartX = null;

    if (Math.abs(distance) >= SWIPE_PX) {
      this.step(distance < 0 ? 1 : -1);
    }
  }
}

/** Grade das imagens do veículo (a primeira maior); o clique abre o visualizador. */
@Component({
  selector: 'am-gallery',
  imports: [RevealDirective],
  templateUrl: './gallery.component.html',
  styleUrl: './gallery.component.scss',
})
export class GalleryComponent {
  readonly images = input.required<ProductImage[]>();
  readonly name = input('');

  private readonly dialog = inject(Dialog);

  protected url(image: ProductImage): string | null {
    return imageUrl(image.url);
  }

  protected open(index: number): void {
    this.dialog.open(GalleryViewerComponent, {
      data: { images: this.images(), index, name: this.name() } satisfies ViewerData,
      panelClass: 'gallery-viewer',
      backdropClass: 'confirm-backdrop',
      ariaLabel: `Galeria de ${this.name()}`,
    });
  }
}
