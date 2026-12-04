import { DecimalPipe } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { ProductReviews, PublicReview } from '../catalog/catalog.models';
import { ProductService } from '../catalog/product.service';

const STAR_COUNT = 5;

@Component({
  selector: 'am-reviews',
  imports: [DecimalPipe],
  templateUrl: './reviews.component.html',
  styleUrl: './reviews.component.scss',
})
export class ReviewsComponent {
  readonly productId = input.required<number>();

  private readonly productService = inject(ProductService);

  protected readonly average = signal<number | null>(null);
  protected readonly total = signal(0);
  protected readonly items = signal<PublicReview[]>([]);
  protected readonly hasMore = signal(false);
  protected readonly loading = signal(false);
  protected readonly stars = Array.from({ length: STAR_COUNT }, (_, index) => index + 1);

  private nextPage = 0;

  constructor() {
    // recomeça do zero sempre que o veículo muda
    toObservable(this.productId)
      .pipe(switchMap((id) => this.productService.reviews(id, 0)))
      .subscribe((result) => {
        this.items.set([]);
        this.apply(result);
      });
  }

  protected loadMore(): void {
    this.loading.set(true);

    this.productService.reviews(this.productId(), this.nextPage).subscribe({
      next: (result) => this.apply(result),
      error: () => this.loading.set(false),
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
