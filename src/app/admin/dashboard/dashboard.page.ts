import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, EMPTY, forkJoin, merge, switchMap, tap } from 'rxjs';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { ToastService } from '../../core/toast/toast.service';
import { SalesByCategory, SalesByDay, SalesByProduct } from '../admin.models';
import { CellDirective } from '../shared/cell.directive';
import { Column, DataTableComponent } from '../shared/data-table.component';
import { writeListQuery } from '../shared/admin-filters';
import { ReportService } from './report.service';
import { SalesChartComponent } from './sales-chart.component';

const MAX_PERIOD_DAYS = 366;
const DAY_MS = 86_400_000;
const PERIOD_MESSAGE = 'Escolha um período de até 366 dias.';

interface Period {
  from: string;
  to: string;
}

type Preset = 'month' | 'last30' | 'year';

const PRESETS: { key: Preset; label: string }[] = [
  { key: 'month', label: 'Este mês' },
  { key: 'last30', label: 'Últimos 30 dias' },
  { key: 'year', label: 'Este ano' },
];

// data local no formato yyyy-MM-dd (toISOString usaria UTC e viraria o dia perto da meia-noite)
function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${date.getFullYear()}-${month}-${day}`;
}

function presetPeriod(preset: Preset, today = new Date()): Period {
  const to = toIsoDate(today);

  if (preset === 'year') {
    return { from: `${today.getFullYear()}-01-01`, to };
  }

  if (preset === 'last30') {
    return {
      from: toIsoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29)),
      to,
    };
  }

  return { from: toIsoDate(new Date(today.getFullYear(), today.getMonth(), 1)), to };
}

// os dois lados em UTC para a diferença contar dias inteiros, sem efeito de horário de verão
function isValidPeriod({ from, to }: Period): boolean {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);

  if (Number.isNaN(start) || Number.isNaN(end) || start > end) {
    return false;
  }

  return (end - start) / DAY_MS + 1 <= MAX_PERIOD_DAYS;
}

function dayLabel(day: string): string {
  const [, month, dayOfMonth] = day.split('-');

  return `${dayOfMonth}/${month}`;
}

/** Painel de vendas: totais, gráficos, relatório por produto e PDF. */
@Component({
  selector: 'am-dashboard-page',
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    CellDirective,
    DataTableComponent,
    SalesChartComponent,
  ],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
})
export class DashboardPage implements OnInit {
  private readonly reportService = inject(ReportService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly presets = PRESETS;
  protected readonly periodMessage = PERIOD_MESSAGE;

  protected readonly filters = new FormGroup({
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true }),
  });

  protected readonly period = signal<Period>(presetPeriod('month'));
  protected readonly periodValid = computed(() => isValidPeriod(this.period()));

  protected readonly days = signal<SalesByDay[]>([]);
  protected readonly categories = signal<SalesByCategory[]>([]);
  protected readonly products = signal<SalesByProduct[]>([]);
  protected readonly loading = signal(false);
  protected readonly downloading = signal(false);

  protected readonly revenue = computed(() => this.days().reduce((sum, day) => sum + day.total, 0));
  protected readonly orderCount = computed(() =>
    this.days().reduce((sum, day) => sum + day.orders, 0),
  );
  protected readonly averageTicket = computed(() =>
    this.orderCount() > 0 ? this.revenue() / this.orderCount() : 0,
  );

  protected readonly dayLabels = computed(() => this.days().map((day) => dayLabel(day.day)));
  protected readonly dayTotals = computed(() => this.days().map((day) => day.total));
  protected readonly categoryLabels = computed(() =>
    this.categories().map((item) => item.categoryName),
  );
  protected readonly categoryTotals = computed(() => this.categories().map((item) => item.total));

  protected readonly sortedProducts = computed(() =>
    [...this.products()].sort((first, second) => second.total - first.total),
  );

  protected readonly columns: Column<SalesByProduct>[] = [
    { key: 'productName', header: 'Produto', cell: (product) => product.productName },
    {
      key: 'quantity',
      header: 'Quantidade',
      cell: (product) => String(product.quantity),
      align: 'end',
    },
    { key: 'total', header: 'Total', cell: () => '', align: 'end' },
  ];

  ngOnInit(): void {
    // mudar qualquer data (ou preset) só escreve na URL; quem busca é a URL
    const { from, to } = this.filters.controls;

    merge(from.valueChanges, to.valueChanges)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.writePeriod(this.filters.getRawValue()));

    this.route.queryParamMap
      .pipe(
        tap((params) => {
          const fallback = presetPeriod('month');
          const period = {
            from: params.get('from') || fallback.from,
            to: params.get('to') || fallback.to,
          };

          this.period.set(period);
          this.filters.setValue(period, { emitEvent: false });
        }),
        switchMap(() => this.fetch()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(([days, categories, products]) => {
        this.days.set(days);
        this.categories.set(categories);
        this.products.set(products);
        this.loading.set(false);
      });
  }

  protected applyPreset(preset: Preset): void {
    this.writePeriod(presetPeriod(preset));
  }

  protected downloadPdf(): void {
    const { from, to } = this.period();

    if (!this.periodValid() || this.downloading()) {
      return;
    }

    this.downloading.set(true);

    this.reportService.pdf(from, to).subscribe({
      next: ({ blob, fileName }) => {
        this.saveFile(blob, fileName);
        this.downloading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.reportService
          .readBlobError(error)
          .then(([message]) => this.toastService.show(message, 'error'))
          // sem conseguir ler o corpo, cai no aviso genérico do status
          .catch(() => this.errorHandler.handle(error))
          // o botão volta a funcionar mesmo se a leitura do erro falhar
          .finally(() => this.downloading.set(false));
      },
    });
  }

  private writePeriod({ from, to }: Period): void {
    void writeListQuery(this.router, { page: 0, from, to });
  }

  // o link temporário dispara o download e a URL do blob é liberada logo depois
  private saveFile(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = fileName;
    link.click();

    URL.revokeObjectURL(url);
  }

  private fetch() {
    const { from, to } = this.period();

    // período inválido não chama a API; a mensagem aparece na tela
    if (!this.periodValid()) {
      this.loading.set(false);

      return EMPTY;
    }

    this.loading.set(true);

    return forkJoin([
      this.reportService.byDay(from, to),
      this.reportService.byCategory(from, to),
      this.reportService.byProduct(from, to),
    ]).pipe(
      catchError((error) => {
        this.loading.set(false);
        this.errorHandler.handle(error);

        return EMPTY;
      }),
    );
  }
}
