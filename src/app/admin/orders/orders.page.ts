import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, debounceTime, EMPTY, merge, switchMap, tap } from 'rxjs';
import { Page } from '../../core/api/api.models';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { ORDER_STATUS_LABELS, OrderStatus, OrderSummary } from '../../orders/orders.models';
import { readListQuery, writeListQuery } from '../shared/admin-filters';
import { CellDirective } from '../shared/cell.directive';
import { Column, DataTableComponent } from '../shared/data-table.component';
import { PaginatorComponent } from '../shared/paginator.component';
import { OrderAdminService } from './order-admin.service';

const TEXT_DEBOUNCE_MS = 300;

const STATUSES = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];

/** Listagem de pedidos do painel, com filtros na URL. */
@Component({
  selector: 'am-orders-page',
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    DatePipe,
    DataTableComponent,
    CellDirective,
    PaginatorComponent,
  ],
  templateUrl: './orders.page.html',
  styleUrl: './orders.page.scss',
})
export class OrdersPage implements OnInit {
  private readonly orderService = inject(OrderAdminService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statusLabels = ORDER_STATUS_LABELS;
  protected readonly statuses = STATUSES;

  protected readonly orders = signal<OrderSummary[]>([]);
  protected readonly page = signal<Page<OrderSummary>['page'] | null>(null);
  protected readonly loading = signal(false);

  protected readonly columns: Column<OrderSummary>[] = [
    { key: 'id', header: 'Nº', cell: (order) => String(order.id) },
    { key: 'clientName', header: 'Cliente', cell: (order) => order.clientName },
    { key: 'status', header: 'Status', cell: (order) => ORDER_STATUS_LABELS[order.status] },
    { key: 'total', header: 'Total', cell: () => '', align: 'end' },
    { key: 'createdAt', header: 'Criado em', cell: () => '' },
  ];

  protected readonly filters = new FormGroup({
    status: new FormControl('', { nonNullable: true }),
    clientId: new FormControl('', { nonNullable: true }),
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    // o código do cliente espera o fim da digitação; o resto vale na hora
    const { status, clientId, from, to } = this.filters.controls;

    merge(
      clientId.valueChanges.pipe(debounceTime(TEXT_DEBOUNCE_MS)),
      status.valueChanges,
      from.valueChanges,
      to.valueChanges,
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.applyFilters());

    // a URL manda: voltar no navegador refaz a lista com os filtros anteriores
    this.route.queryParamMap
      .pipe(
        tap(() => this.syncFilters()),
        switchMap(() => this.fetch()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        this.orders.set(page.content);
        this.page.set(page.page);
        this.loading.set(false);
      });
  }

  protected goToPage(page: number): void {
    void writeListQuery(this.router, { ...readListQuery(this.route), page });
  }

  protected labelOf(status: OrderStatus): string {
    return ORDER_STATUS_LABELS[status];
  }

  protected open(order: OrderSummary): void {
    void this.router.navigate(['/admin/pedidos', order.id]);
  }

  private applyFilters(): void {
    const { status, clientId, from, to } = this.filters.getRawValue();

    void writeListQuery(this.router, { page: 0, status, clientId: clientId.trim(), from, to });
  }

  // espelha a URL nos campos sem disparar nova busca
  private syncFilters(): void {
    const query = readListQuery(this.route);

    this.filters.setValue(
      {
        status: String(query['status'] ?? ''),
        clientId: String(query['clientId'] ?? ''),
        from: String(query['from'] ?? ''),
        to: String(query['to'] ?? ''),
      },
      { emitEvent: false },
    );
  }

  private fetch() {
    const query = readListQuery(this.route);
    const clientId = Number(query['clientId']);

    this.loading.set(true);

    return this.orderService
      .search(
        {
          status: query['status'] as OrderStatus | undefined,
          clientId: clientId > 0 ? clientId : undefined,
          from: query['from'] as string | undefined,
          to: query['to'] as string | undefined,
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
}
