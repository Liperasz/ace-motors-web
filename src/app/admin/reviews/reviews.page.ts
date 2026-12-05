import { Dialog } from '@angular/cdk/dialog';
import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  catchError,
  debounceTime,
  firstValueFrom,
  forkJoin,
  map,
  merge,
  of,
  Subject,
  switchMap,
} from 'rxjs';
import { Product, PublicReview } from '../../catalog/catalog.models';
import { Page } from '../../core/api/api.models';
import { AuthService } from '../../core/auth/auth.service';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { ToastService } from '../../core/toast/toast.service';
import { AdminProductService } from '../products/admin-product.service';
import { readListQuery, writeListQuery } from '../shared/admin-filters';
import { PaginatorComponent } from '../shared/paginator.component';
import { ReasonDialogComponent, ReasonDialogData } from './reason-dialog.component';
import { ReviewAdminService } from './review-admin.service';

const SEARCH_DEBOUNCE_MS = 300;
const OPTION_COUNT = 10;
const STARS = [1, 2, 3, 4, 5];

/** Moderação de avaliações: escolhe um produto e lista as avaliações dele, com remoção por motivo. */
@Component({
  selector: 'am-reviews-page',
  imports: [ReactiveFormsModule, DatePipe, PaginatorComponent],
  templateUrl: './reviews.page.html',
  styleUrl: './reviews.page.scss',
})
export class ReviewsPage implements OnInit {
  private readonly reviewService = inject(ReviewAdminService);
  private readonly productService = inject(AdminProductService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly dialog = inject(Dialog);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new Subject<void>();

  protected readonly stars = STARS;
  protected readonly canModerate = computed(() =>
    this.authService.hasPermission('ROLE_MODERATE_REVIEW'),
  );

  protected readonly product = signal<Product | null>(null);
  protected readonly reviews = signal<PublicReview[]>([]);
  protected readonly page = signal<Page<PublicReview>['page'] | null>(null);
  protected readonly loading = signal(false);
  protected readonly options = signal<Product[]>([]);
  // opção realçada pelas setas; -1 quando nenhuma
  protected readonly activeIndex = signal(-1);

  protected readonly search = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    this.search.valueChanges
      .pipe(
        debounceTime(SEARCH_DEBOUNCE_MS),
        switchMap((term) => this.findProducts(term.trim())),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((products) => {
        this.options.set(products);
        this.activeIndex.set(-1);
      });

    // a URL manda: o produto e a página vêm dela, e a remoção apenas refaz a busca
    merge(this.route.queryParamMap, this.refresh)
      .pipe(
        switchMap(() => this.fetch()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ product, reviews }) => {
        this.product.set(product);
        this.reviews.set(reviews?.reviews.content ?? []);
        this.page.set(reviews?.reviews.page ?? null);
        this.loading.set(false);

        // removeu a última avaliação de uma página que não é a primeira, então volta uma página
        const number = reviews?.reviews.page.number ?? 0;

        if (reviews && reviews.reviews.content.length === 0 && number > 0) {
          this.goToPage(number - 1);
        }
      });
  }

  protected optionId(index: number): string {
    return `reviews-product-option-${index}`;
  }

  // teclado do combobox: setas andam em círculo, Enter escolhe a opção realçada, Esc fecha a lista
  protected onSearchKey(event: KeyboardEvent): void {
    const count = this.options().length;

    if (count === 0) {
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;

      this.activeIndex.update((index) => (index + step + count) % count);
    } else if (event.key === 'Enter' && this.activeIndex() >= 0) {
      event.preventDefault();
      this.choose(this.options()[this.activeIndex()]);
    } else if (event.key === 'Escape') {
      this.options.set([]);
      this.activeIndex.set(-1);
    }
  }

  protected choose(product: Product): void {
    this.search.reset('', { emitEvent: false });
    this.options.set([]);
    this.activeIndex.set(-1);
    void writeListQuery(this.router, { page: 0, productId: product.id });
  }

  protected clearProduct(): void {
    void writeListQuery(this.router, { page: 0 });
  }

  protected goToPage(page: number): void {
    void writeListQuery(this.router, { ...readListQuery(this.route), page });
  }

  protected async remove(review: PublicReview): Promise<void> {
    const data: ReasonDialogData = {
      title: 'Remover avaliação',
      confirmLabel: 'Remover avaliação',
      submit: (reason) => this.reviewService.remove(review.id, reason),
    };

    const ref = this.dialog.open<string | undefined>(ReasonDialogComponent, { data });
    const reason = await firstValueFrom(ref.closed);

    if (reason) {
      this.toastService.show('Avaliação removida.');
      this.refresh.next();
    }
  }

  private findProducts(term: string) {
    if (term === '') {
      return of<Product[]>([]);
    }

    return this.productService.search({ name: term }, 0, OPTION_COUNT).pipe(
      map((page) => page.content),
      catchError((error) => {
        this.errorHandler.handle(error);

        return of<Product[]>([]);
      }),
    );
  }

  private fetch() {
    const query = readListQuery(this.route);
    const productId = Number(query['productId']) || null;

    if (productId === null) {
      return of({ product: null, reviews: null });
    }

    this.loading.set(true);

    // o produto só é buscado quando mudou; recarregar a lista não precisa dele de novo
    const current = this.product();
    const product$ = current?.id === productId ? of(current) : this.productService.get(productId);

    return forkJoin({
      product: product$,
      reviews: this.reviewService.forProduct(productId, query.page),
    }).pipe(
      catchError((error) => {
        this.loading.set(false);
        this.errorHandler.handle(error);

        // limpa o que estava na tela para não mostrar dados de outra busca
        return of({ product: null, reviews: null });
      }),
    );
  }
}
