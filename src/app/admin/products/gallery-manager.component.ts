import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { ProductImage } from '../../catalog/catalog.models';
import { imageUrl } from '../../core/api/api-url';
import { ConfirmService } from '../../core/confirm/confirm.service';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { ToastService } from '../../core/toast/toast.service';
import { AdminProductService } from './admin-product.service';

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const ALT_TEXT_MAX = 150;

const NOT_WEBP_MESSAGE = 'Envie a imagem em WebP.';
const TOO_BIG_MESSAGE = 'A imagem passa de 5 MB.';

interface PendingImage {
  id: number;
  file: File;
  altText: string;
}

/** Galeria do produto no painel: envio de WebP, exclusão e reordenação. */
@Component({
  selector: 'am-gallery-manager',
  imports: [CdkDropList, CdkDrag, CdkDragHandle],
  templateUrl: './gallery-manager.component.html',
  styleUrl: './gallery-manager.component.scss',
})
export class GalleryManagerComponent {
  private readonly productService = inject(AdminProductService);
  private readonly confirmService = inject(ConfirmService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly destroyRef = inject(DestroyRef);

  readonly productId = input.required<number>();
  readonly images = input.required<ProductImage[]>();
  readonly changed = output<ProductImage[]>();

  // cópia local ordenada; volta a seguir a entrada sempre que o pai a atualiza
  protected readonly ordered = linkedSignal(() =>
    [...this.images()].sort((a, b) => a.position - b.position),
  );
  protected readonly pending = signal<PendingImage[]>([]);
  protected readonly refusals = signal<string[]>([]);
  protected readonly progress = signal<{ current: number; total: number } | null>(null);
  protected readonly busy = signal(false);
  protected readonly dragging = signal(false);
  protected readonly altMax = ALT_TEXT_MAX;
  protected readonly uploading = computed(() => this.progress() !== null);

  private nextPendingId = 0;
  private destroyed = false;

  constructor() {
    // evita emitir `changed` depois que o componente saiu da tela
    this.destroyRef.onDestroy(() => (this.destroyed = true));
  }

  protected url(image: ProductImage): string | null {
    return imageUrl(image.url);
  }

  protected choose(event: Event): void {
    const input = event.target as HTMLInputElement;

    this.addFiles([...(input.files ?? [])]);

    // limpa a seleção para escolher o mesmo arquivo de novo depois
    input.value = '';
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.addFiles([...(event.dataTransfer?.files ?? [])]);
  }

  protected setAltText(id: number, altText: string): void {
    this.pending.update((items) =>
      items.map((item) => (item.id === id ? { ...item, altText } : item)),
    );
  }

  protected discard(id: number): void {
    this.pending.update((items) => items.filter((item) => item.id !== id));
  }

  protected async upload(): Promise<void> {
    if (this.uploading() || this.busy()) {
      return;
    }

    const items = this.pending();

    for (const [index, item] of items.entries()) {
      this.progress.set({ current: index + 1, total: items.length });

      try {
        const image = await firstValueFrom(
          this.productService.addImage(
            this.productId(),
            item.file,
            item.altText.trim() || undefined,
          ),
        );

        if (this.destroyed) {
          return;
        }

        this.discard(item.id);
        this.changed.emit([...this.ordered(), image]);
      } catch (error) {
        if (this.destroyed) {
          return;
        }

        this.reportUploadError(error);

        // o que falhou e o restante continuam na fila para tentar de novo
        break;
      }
    }

    this.progress.set(null);
  }

  protected async remove(image: ProductImage): Promise<void> {
    if (this.busy() || this.uploading()) {
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Excluir imagem',
      message: 'A imagem será excluída da galeria. Isso não pode ser desfeito.',
      confirmLabel: 'Excluir imagem',
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    this.busy.set(true);

    this.productService
      .removeImage(this.productId(), image.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.changed.emit(
            this.renumber(this.ordered().filter((current) => current.id !== image.id)),
          );
        },
        error: (error) => {
          this.busy.set(false);
          this.errorHandler.handle(error);
        },
      });
  }

  protected move(index: number, offset: number): void {
    this.relocate(index, index + offset);
  }

  protected drop(event: CdkDragDrop<unknown>): void {
    this.relocate(event.previousIndex, event.currentIndex);
  }

  private relocate(from: number, to: number): void {
    const previous = this.ordered();

    if (this.busy() || this.uploading() || to < 0 || to >= previous.length || from === to) {
      return;
    }

    const next = [...previous];

    next.splice(to, 0, ...next.splice(from, 1));

    // mostra a nova ordem já, e volta à anterior caso a API recuse
    this.ordered.set(next);
    this.busy.set(true);

    this.productService
      .reorderImages(
        this.productId(),
        next.map((image) => image.id),
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.changed.emit(this.renumber(next));
        },
        error: (error) => {
          this.busy.set(false);
          this.ordered.set(previous);
          this.errorHandler.handle(error);
        },
      });
  }

  private renumber(images: ProductImage[]): ProductImage[] {
    return images.map((image, index) => ({ ...image, position: index + 1 }));
  }

  private addFiles(files: File[]): void {
    const refusals: string[] = [];
    const accepted: PendingImage[] = [];

    for (const file of files) {
      if (file.type !== 'image/webp') {
        refusals.push(`${file.name}: ${NOT_WEBP_MESSAGE}`);
      } else if (file.size > IMAGE_MAX_BYTES) {
        refusals.push(`${file.name}: ${TOO_BIG_MESSAGE}`);
      } else {
        accepted.push({ id: this.nextPendingId++, file, altText: '' });
      }
    }

    this.refusals.set(refusals);
    this.pending.update((items) => [...items, ...accepted]);
  }

  private reportUploadError(error: unknown): void {
    if (error instanceof HttpErrorResponse && error.status === 413) {
      this.toastService.show(TOO_BIG_MESSAGE, 'error');

      return;
    }

    this.errorHandler.handle(error);
  }
}
