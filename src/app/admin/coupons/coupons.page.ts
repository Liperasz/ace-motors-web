import { CurrencyPipe, formatNumber } from '@angular/common';
import { Component, computed, DestroyRef, inject, LOCALE_ID, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, EMPTY, merge, switchMap, tap } from 'rxjs';
import { Page } from '../../core/api/api.models';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmService } from '../../core/confirm/confirm.service';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { COUPON_TYPE_LABELS, Coupon } from '../admin.models';
import { readListQuery, writeListQuery } from '../shared/admin-filters';
import { CellDirective } from '../shared/cell.directive';
import { Column, DataTableComponent } from '../shared/data-table.component';
import { PaginatorComponent } from '../shared/paginator.component';
import { CouponAdminService } from './coupon-admin.service';

const TEXT_DEBOUNCE_MS = 300;

// a API manda `yyyy-MM-dd`; trocar a ordem do texto evita o fuso horário de um `Date`
function formatDate(date: string): string {
  const [year, month, day] = date.split('-');

  return `${day}/${month}/${year}`;
}

/** Listagem de cupons do painel, com filtros na URL e ativação direto na linha. */
@Component({
  selector: 'am-coupons-page',
  imports: [ReactiveFormsModule, RouterLink, DataTableComponent, CellDirective, PaginatorComponent],
  templateUrl: './coupons.page.html',
  styleUrl: './coupons.page.scss',
})
export class CouponsPage implements OnInit {
  private readonly couponService = inject(CouponAdminService);
  private readonly authService = inject(AuthService);
  private readonly confirmService = inject(ConfirmService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly locale = inject(LOCALE_ID);
  private readonly currency = new CurrencyPipe(this.locale);

  protected readonly canRegister = computed(() =>
    this.authService.hasPermission('ROLE_REGISTER_COUPON'),
  );

  protected readonly coupons = signal<Coupon[]>([]);
  protected readonly page = signal<Page<Coupon>['page'] | null>(null);
  protected readonly loading = signal(false);
  protected readonly togglingIds = signal<number[]>([]);
  protected readonly errors = signal<string[]>([]);

  protected readonly columns: Column<Coupon>[] = [
    { key: 'code', header: 'Código', cell: (coupon) => coupon.code },
    { key: 'type', header: 'Tipo', cell: (coupon) => COUPON_TYPE_LABELS[coupon.type] },
    { key: 'value', header: 'Valor', cell: (coupon) => this.formatValue(coupon) },
    {
      key: 'validity',
      header: 'Validade',
      cell: (coupon) => `${formatDate(coupon.startDate)} a ${formatDate(coupon.expirationDate)}`,
    },
    {
      key: 'usage',
      header: 'Uso',
      cell: (coupon) => `${coupon.currentUsage} de ${coupon.maxUsage}`,
    },
    { key: 'active', header: 'Ativo', cell: () => '' },
  ];

  protected readonly filters = new FormGroup({
    code: new FormControl('', { nonNullable: true }),
    active: new FormControl('', { nonNullable: true }),
    validOn: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    // o código espera o fim da digitação; o resto vale na hora
    const { code, active, validOn } = this.filters.controls;

    merge(
      code.valueChanges.pipe(debounceTime(TEXT_DEBOUNCE_MS)),
      active.valueChanges,
      validOn.valueChanges,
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
        this.coupons.set(page.content);
        this.page.set(page.page);
        this.loading.set(false);
      });
  }

  protected goToPage(page: number): void {
    void writeListQuery(this.router, { ...readListQuery(this.route), page });
  }

  protected open(coupon: Coupon): void {
    void this.router.navigate(['/admin/cupons', coupon.id]);
  }

  protected async toggle(coupon: Coupon): Promise<void> {
    if (this.togglingIds().includes(coupon.id)) {
      return;
    }

    // só desativar pede confirmação; ativar é inofensivo
    if (coupon.active) {
      const confirmed = await this.confirmService.ask({
        title: 'Desativar cupom',
        message: `O cupom ${coupon.code} deixa de valer em novos pedidos.`,
        confirmLabel: 'Desativar cupom',
        danger: true,
      });

      if (!confirmed) {
        return;
      }
    }

    const active = !coupon.active;

    this.errors.set([]);
    this.togglingIds.update((ids) => [...ids, coupon.id]);

    this.couponService.setActive(coupon.id, active).subscribe({
      next: () => {
        this.finishToggle(coupon.id);
        this.coupons.update((coupons) =>
          coupons.map((item) => (item.id === coupon.id ? { ...item, active } : item)),
        );
      },
      error: (error) => {
        this.finishToggle(coupon.id);
        this.errors.set(this.errorHandler.messages(error));
        this.errorHandler.handle(error);
      },
    });
  }

  protected isToggling(coupon: Coupon): boolean {
    return this.togglingIds().includes(coupon.id);
  }

  private finishToggle(id: number): void {
    this.togglingIds.update((ids) => ids.filter((item) => item !== id));
  }

  // cupom é o único valor em reais que mostra os centavos, e só quando existem
  private formatValue(coupon: Coupon): string {
    if (coupon.type === 'PERCENTAGE') {
      return `${formatNumber(coupon.value, this.locale, '1.0-2')}%`;
    }

    const digits = Number.isInteger(coupon.value) ? '1.0-0' : '1.2-2';

    return this.currency.transform(coupon.value, 'BRL', 'symbol', digits) ?? '';
  }

  private applyFilters(): void {
    const { code, active, validOn } = this.filters.getRawValue();

    void writeListQuery(this.router, { page: 0, code: code.trim(), active, validOn });
  }

  // espelha a URL nos campos sem disparar nova busca
  private syncFilters(): void {
    const query = readListQuery(this.route);

    this.filters.setValue(
      {
        code: String(query['code'] ?? ''),
        active: String(query['active'] ?? ''),
        validOn: String(query['validOn'] ?? ''),
      },
      { emitEvent: false },
    );
  }

  private fetch() {
    const query = readListQuery(this.route);
    const active = query['active'];

    this.loading.set(true);

    return this.couponService
      .search(
        {
          code: query['code'] as string | undefined,
          active: active === undefined ? undefined : active === 'true',
          validOn: query['validOn'] as string | undefined,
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
