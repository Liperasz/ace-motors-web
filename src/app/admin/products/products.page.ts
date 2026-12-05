import { Dialog } from '@angular/cdk/dialog';
import { CurrencyPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  catchError,
  debounceTime,
  EMPTY,
  firstValueFrom,
  merge,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { Page } from '../../core/api/api.models';
import { imageUrl } from '../../core/api/api-url';
import { AuthService } from '../../core/auth/auth.service';
import { Category, Product, ProductStatus } from '../../catalog/catalog.models';
import { CategoryService } from '../../catalog/category.service';
import { coverOf as productCover } from '../../catalog/product.service';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { PRODUCT_STATUS_LABELS } from '../admin.models';
import { CellDirective } from '../shared/cell.directive';
import { readListQuery, writeListQuery } from '../shared/admin-filters';
import { Column, DataTableComponent } from '../shared/data-table.component';
import { PaginatorComponent } from '../shared/paginator.component';
import { StatusDialogComponent, StatusDialogData } from '../shared/status-dialog.component';
import { AdminProductService } from './admin-product.service';
import {
  StatusHistoryDialogComponent,
  StatusHistoryDialogData,
} from './status-history-dialog.component';

const NAME_DEBOUNCE_MS = 300;

// o histórico vem aos poucos no diálogo ("Carregar mais")
const HISTORY_SIZE = 20;

const STATUSES = Object.keys(PRODUCT_STATUS_LABELS) as ProductStatus[];

/** Listagem de produtos do painel, com filtros na URL, troca de status e histórico. */
@Component({
  selector: 'am-products-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    CurrencyPipe,
    DataTableComponent,
    CellDirective,
    PaginatorComponent,
  ],
  templateUrl: './products.page.html',
  styleUrl: './products.page.scss',
})
export class ProductsPage implements OnInit {
  private readonly productService = inject(AdminProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly authService = inject(AuthService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly dialog = inject(Dialog);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reload = new Subject<void>();

  protected readonly statusLabels = PRODUCT_STATUS_LABELS;
  protected readonly statuses = STATUSES;
  protected readonly canRegister = computed(() =>
    this.authService.hasPermission('ROLE_REGISTER_PRODUCT'),
  );

  protected readonly types = signal<Category[]>([]);
  protected readonly technologies = signal<Category[]>([]);
  protected readonly products = signal<Product[]>([]);
  protected readonly page = signal<Page<Product>['page'] | null>(null);
  protected readonly loading = signal(false);
  protected readonly busyId = signal<number | null>(null);

  protected readonly columns: Column<Product>[] = [
    { key: 'thumbnail', header: '', cell: () => '', width: '4rem' },
    { key: 'name', header: 'Nome', cell: (product) => product.name },
    { key: 'type', header: 'Tipo', cell: (product) => this.typeOf(product) },
    { key: 'price', header: 'Preço', cell: () => '', align: 'end' },
    {
      key: 'stock',
      header: 'Estoque',
      cell: (product) => (product.stockQuantity === null ? '—' : String(product.stockQuantity)),
      align: 'end',
    },
    { key: 'status', header: 'Status', cell: (product) => PRODUCT_STATUS_LABELS[product.status] },
    { key: 'actions', header: '', cell: () => '', align: 'end' },
  ];

  protected readonly filters = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    type: new FormControl('', { nonNullable: true }),
    technology: new FormControl('', { nonNullable: true }),
    status: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.categoryService.types().subscribe((types) => this.types.set(types));
    this.categoryService
      .technologies()
      .subscribe((technologies) => this.technologies.set(technologies));

    // o nome espera o fim da digitação; os demais filtros valem na hora
    const { name, type, technology, status } = this.filters.controls;

    merge(
      name.valueChanges.pipe(debounceTime(NAME_DEBOUNCE_MS)),
      type.valueChanges,
      technology.valueChanges,
      status.valueChanges,
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.applyFilters());

    // a URL manda: voltar no navegador refaz a lista com os filtros anteriores
    merge(this.route.queryParamMap, this.reload)
      .pipe(
        tap(() => this.syncFilters()),
        switchMap(() => this.fetch()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        this.products.set(page.content);
        this.page.set(page.page);
        this.loading.set(false);
      });
  }

  protected goToPage(page: number): void {
    void writeListQuery(this.router, { ...readListQuery(this.route), page });
  }

  protected edit(product: Product): void {
    void this.router.navigate(['/admin/produtos', product.id]);
  }

  protected labelOf(status: ProductStatus): string {
    return PRODUCT_STATUS_LABELS[status];
  }

  // o caminho da imagem é relativo à api, então precisa do endereço dela (senão o navegador pede ao próprio site)
  protected coverOf(product: Product): string | null {
    return imageUrl(productCover(product));
  }

  protected async changeStatus(product: Product): Promise<void> {
    const data: StatusDialogData = {
      title: `Alterar o status de ${product.name}`,
      current: product.status,
      options: STATUSES.filter((status) => status !== product.status).map((status) => ({
        value: status,
        label: PRODUCT_STATUS_LABELS[status],
      })),
      submit: (result) =>
        this.productService.changeStatus(product.id, {
          status: result.status as ProductStatus,
          notes: result.notes,
        }),
    };

    const ref = this.dialog.open(StatusDialogComponent, { data });
    const result = await firstValueFrom(ref.closed);

    if (result) {
      this.reload.next();
    }
  }

  protected showHistory(product: Product): void {
    this.busyId.set(product.id);

    this.productService.history(product.id, 0, HISTORY_SIZE).subscribe({
      next: (history) => {
        this.busyId.set(null);

        this.dialog.open<void, StatusHistoryDialogData>(StatusHistoryDialogComponent, {
          data: {
            title: `Histórico de ${product.name}`,
            changes: history.content,
            totalPages: history.page.totalPages,
            loadPage: (page) =>
              this.productService
                .history(product.id, page, HISTORY_SIZE)
                .pipe(tap({ error: (error) => this.errorHandler.handle(error) })),
            labels: PRODUCT_STATUS_LABELS,
          },
        });
      },
      error: (error) => {
        this.busyId.set(null);
        this.errorHandler.handle(error);
      },
    });
  }

  private applyFilters(): void {
    const { name, type, technology, status } = this.filters.getRawValue();

    void writeListQuery(this.router, { page: 0, name: name.trim(), type, technology, status });
  }

  // espelha a URL nos campos sem disparar nova busca
  private syncFilters(): void {
    const query = readListQuery(this.route);

    this.filters.setValue(
      {
        name: String(query['name'] ?? ''),
        type: String(query['type'] ?? ''),
        technology: String(query['technology'] ?? ''),
        status: String(query['status'] ?? ''),
      },
      { emitEvent: false },
    );
  }

  private fetch() {
    const query = readListQuery(this.route);
    const categoryIds = [query['type'], query['technology']]
      .filter((id) => id !== undefined)
      .map(Number)
      // URL editada à mão pode trazer texto, que viraria NaN
      .filter((id) => Number.isFinite(id));

    this.loading.set(true);

    return this.productService
      .search(
        {
          name: query['name'] as string | undefined,
          categoryId: categoryIds,
          status: query['status'] as ProductStatus | undefined,
        },
        query.page,
      )
      .pipe(
        catchError((error) => {
          this.loading.set(false);
          this.errorHandler.handle(error);

          return EMPTY;
        }),
      );
  }

  private typeOf(product: Product): string {
    const names = product.categories
      .filter((category) => category.group === 'VEHICLE_TYPE')
      .map((category) => category.name);

    return names.length > 0 ? names.join(', ') : '—';
  }
}
