import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { EMPTY, Subject, catchError, map, of, switchMap } from 'rxjs';
import { Page } from '../core/api/api.models';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { ProductFilter } from './catalog.models';
import { CategoryService } from './category.service';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';
import { FilterBarComponent } from './filter-bar.component';
import { ProductService } from './product.service';
import { VitrineGridComponent, VitrineItem } from './vitrine-grid.component';

type CatalogStatus = 'loading' | 'ready' | 'failed';

interface PageRequest {
  filter: ProductFilter;
  page: number;
}

// nomes dos parâmetros na URL (em português, como o resto das rotas)
const QUERY_PARAMS = {
  name: 'nome',
  typeId: 'tipo',
  technologyId: 'tecnologia',
  minPrice: 'min',
  maxPrice: 'max',
} as const;

function numberParam(params: ParamMap, key: string): number | undefined {
  const text = params.get(key);
  const value = text === null || text.trim() === '' ? NaN : Number(text);

  return Number.isFinite(value) ? value : undefined;
}

function filterFrom(params: ParamMap): ProductFilter {
  const filter: ProductFilter = {};
  const name = params.get(QUERY_PARAMS.name)?.trim();
  const numbers = ['typeId', 'technologyId', 'minPrice', 'maxPrice'] as const;

  if (name) {
    filter.name = name;
  }

  for (const key of numbers) {
    const value = numberParam(params, QUERY_PARAMS[key]);

    if (value !== undefined) {
      filter[key] = value;
    }
  }

  return filter;
}

@Component({
  selector: 'am-catalog-page',
  imports: [PageHeadingComponent, FilterBarComponent, VitrineGridComponent],
  templateUrl: './catalog.page.html',
  styleUrl: './catalog.page.scss',
})
export class CatalogPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productService = inject(ProductService);
  private readonly errorHandler = inject(ErrorHandlerService);

  private readonly groups = toSignal(
    inject(CategoryService)
      .groups()
      .pipe(catchError(() => of({ types: [], technologies: [] }))),
    { initialValue: { types: [], technologies: [] } },
  );

  protected readonly filter = toSignal(this.route.queryParamMap.pipe(map(filterFrom)), {
    initialValue: {} as ProductFilter,
  });

  protected readonly types = computed(() => this.groups().types);
  protected readonly technologies = computed(() => this.groups().technologies);
  protected readonly products = signal<VitrineItem[]>([]);
  protected readonly status = signal<CatalogStatus>('loading');
  protected readonly loadingMore = signal(false);
  protected readonly total = signal<number | null>(null);
  protected readonly hasMore = signal(false);

  private readonly requests = new Subject<PageRequest>();
  private currentPage = 0;

  constructor() {
    // uma busca nova cancela a anterior, assim respostas atrasadas não sobrescrevem a lista
    this.requests
      .pipe(
        switchMap((request) =>
          this.productService.search(request.filter, request.page).pipe(
            map((response) => ({ request, response })),
            catchError((error) => {
              this.onFailure(request, error);

              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ request, response }) => this.onPage(request, response));

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.status.set('loading');
      this.requests.next({ filter: filterFrom(params), page: 0 });
    });
  }

  protected changeFilter(filter: ProductFilter): void {
    const queryParams: Record<string, string | number | null> = {};

    for (const [key, param] of Object.entries(QUERY_PARAMS)) {
      queryParams[param] = filter[key as keyof ProductFilter] ?? null;
    }

    void this.router.navigate([], { relativeTo: this.route, queryParams, replaceUrl: true });
  }

  protected clearFilters(): void {
    this.changeFilter({});
  }

  protected retry(): void {
    this.status.set('loading');
    this.requests.next({ filter: this.filter(), page: 0 });
  }

  protected loadMore(): void {
    this.loadingMore.set(true);
    this.requests.next({ filter: this.filter(), page: this.currentPage + 1 });
  }

  private onPage(request: PageRequest, response: Page<VitrineItem>): void {
    const { number, totalPages, totalElements } = response.page;

    this.products.update((current) =>
      request.page === 0 ? response.content : [...current, ...response.content],
    );
    this.currentPage = number;
    this.hasMore.set(number < totalPages - 1);
    this.total.set(totalElements);
    this.loadingMore.set(false);
    this.status.set('ready');
  }

  private onFailure(request: PageRequest, error: unknown): void {
    this.loadingMore.set(false);

    // falha ao carregar mais mantém a lista e avisa por toast; a primeira página mostra o estado de erro
    if (request.page > 0) {
      this.errorHandler.handle(error);

      return;
    }

    this.products.set([]);
    this.total.set(null);
    this.hasMore.set(false);
    this.status.set('failed');
  }
}
