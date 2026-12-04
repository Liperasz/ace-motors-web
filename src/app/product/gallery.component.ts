import { Dialog, DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, HostListener, inject, input } from '@angular/core';
import { imageUrl } from '../core/api/api-url';
import { ProductImage } from '../catalog/catalog.models';

interface ViewerData {
  images: ProductImage[];
  index: number;
}

/** Visualizador em tela cheia: setas navegam entre as imagens e Esc fecha. */
@Component({
  selector: 'am-gallery-viewer',
  template: `
    <div class="viewer" role="dialog" aria-modal="true" aria-label="Galeria de imagens">
      <button class="viewer__close" type="button" aria-label="Fechar" (click)="close()">×</button>

      <button class="viewer__arrow" type="button" aria-label="Imagem anterior" (click)="step(-1)">
        ‹
      </button>
      <img class="viewer__image" [src]="current()" [alt]="alt()" />
      <button class="viewer__arrow" type="button" aria-label="Próxima imagem" (click)="step(1)">
        ›
      </button>
    </div>
  `,
  styles: `
    .viewer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      width: 100vw;
      height: 100vh;
      padding: 1rem;
      background: rgba(18, 18, 18, 0.96);
    }

    .viewer__image {
      flex: 1;
      min-width: 0;
      max-height: 100%;
      object-fit: contain;
    }

    .viewer__arrow,
    .viewer__close {
      border: 0;
      background: none;
      color: var(--paper);
      font-size: 3rem;
      line-height: 1;
      cursor: pointer;
    }

    .viewer__close {
      position: absolute;
      top: 1rem;
      right: 1.5rem;
    }
  `,
})
export class GalleryViewerComponent {
  private readonly data = inject<ViewerData>(DIALOG_DATA);
  private readonly dialogRef = inject(DialogRef);
  private index = this.data.index;

  protected current(): string | null {
    return imageUrl(this.data.images[this.index].url);
  }

  protected alt(): string {
    return this.data.images[this.index].altText ?? '';
  }

  protected close(): void {
    this.dialogRef.close();
  }

  @HostListener('document:keydown', ['$event'])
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

    this.index = (this.index + direction + count) % count;
  }
}

/** Grade 2fr/1fr/1fr das imagens do veículo; o clique abre o visualizador. */
@Component({
  selector: 'am-gallery',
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
      data: { images: this.images(), index } satisfies ViewerData,
      panelClass: 'gallery-viewer',
    });
  }
}
