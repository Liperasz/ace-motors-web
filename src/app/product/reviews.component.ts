import { Dialog } from '@angular/cdk/dialog';
import { DecimalPipe, I18nPluralPipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { catchError, firstValueFrom, of, switchMap } from 'rxjs';
import { ProductReviews, PublicReview } from '../catalog/catalog.models';
import { ProductService } from '../catalog/product.service';
import { AuthService } from '../core/auth/auth.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { ReviewableItem } from '../orders/orders.models';
import {
  ReviewDialogComponent,
  ReviewDialogData,
  ReviewDialogResult,
} from '../orders/review-dialog.component';
import { ReviewService } from '../orders/review.service';

const STAR_COUNT = 5;

// singular e plural do total de avaliações
const COUNT_LABELS = { '=1': '1 avaliação', other: '# avaliações' };

@Component({
  selector: 'am-reviews',
  imports: [DecimalPipe, I18nPluralPipe],
  templateUrl: './reviews.component.html',
  styleUrl: './reviews.component.scss',
})
export class ReviewsComponent {
  readonly productId = input.required<number>();

  private readonly productService = inject(ProductService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly auth = inject(AuthService);
  private readonly reviewService = inject(ReviewService);
  private readonly dialog = inject(Dialog);

  protected readonly average = signal<number | null>(null);
  protected readonly total = signal(0);
  protected readonly items = signal<PublicReview[]>([]);
  protected readonly hasMore = signal(false);
  protected readonly loading = signal(false);
  protected readonly reviewable = signal<ReviewableItem[]>([]);
  protected readonly countLabels = COUNT_LABELS;
  protected readonly stars = Array.from({ length: STAR_COUNT }, (_, index) => index + 1);

  private nextPage = 0;

  // muda a cada avaliação publicada, para recarregar lista, média e itens pendentes
  private readonly refresh = signal(0);

  private readonly source = computed(() => ({
    id: this.productId(),
    client: this.auth.profile()?.userType === 'CLIENT',
    refresh: this.refresh(),
  }));

  constructor() {
    // recomeça do zero sempre que o veículo muda ou uma avaliação é publicada
    toObservable(this.source)
      .pipe(switchMap(({ id }) => this.productService.reviews(id, 0)))
      .subscribe((result) => {
        this.items.set([]);
        this.apply(result);
      });

    // só cliente logado consulta os itens que ainda pode avaliar
    toObservable(this.source)
      .pipe(
        switchMap(({ id, client }) =>
          client ? this.reviewService.reviewable(id).pipe(catchError(() => of([]))) : of([]),
        ),
      )
      .subscribe((items) => this.reviewable.set(items));
  }

  protected label(item: ReviewableItem): string {
    const base = `Avaliar meu ${item.productName}`;

    return this.reviewable().length > 1 ? `${base} · pedido nº ${item.orderId}` : base;
  }

  protected async openReview(item: ReviewableItem): Promise<void> {
    const ref = this.dialog.open<ReviewDialogResult, ReviewDialogData>(ReviewDialogComponent, {
      data: { orderItemId: item.orderItemId, productName: item.productName, review: null },
      backdropClass: 'confirm-backdrop',
      ariaLabel: `Avaliar ${item.productName}`,
    });

    if (await firstValueFrom(ref.closed)) {
      this.refresh.update((value) => value + 1);
    }
  }

  protected loadMore(): void {
    this.loading.set(true);

    this.productService.reviews(this.productId(), this.nextPage).subscribe({
      next: (result) => this.apply(result),
      error: (error) => {
        this.loading.set(false);
        this.errorHandler.handle(error);
      },
    });
  }

  private apply(result: ProductReviews): void {
    const { content, page } = result.reviews;

    this.average.set(result.averageRating);
    this.total.set(page.totalElements);
    this.items.update((items) => [...items, ...content]);
    this.hasMore.set(page.number + 1 < page.totalPages);
    this.nextPage = page.number + 1;
    this.loading.set(false);
  }
}
