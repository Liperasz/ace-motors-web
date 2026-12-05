import { Dialog } from '@angular/cdk/dialog';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, LOCALE_ID, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom, Subscription } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmService } from '../../core/confirm/confirm.service';
import { ErrorHandlerService } from '../../core/errors/error-handler.service';
import { paymentDeadline } from '../../shared/deadline';
import { ORDER_STATUS_LABELS, Order, OrderStatus, Payment } from '../../orders/orders.models';
import {
  ADMIN_ORDER_TRANSITIONS,
  OrderStatusChangeAdmin,
  PAYMENT_STATUS_LABELS,
} from '../admin.models';
import { StatusDialogComponent, StatusDialogData } from '../shared/status-dialog.component';
import { OrderAdminService } from './order-admin.service';

const PAGE_SIZE = 20;

/** Detalhe do pedido no painel: itens, pagamentos, confirmação do PIX, status e histórico. */
@Component({
  selector: 'am-admin-order-detail-page',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './order-detail.page.html',
  styleUrl: './order-detail.page.scss',
})
export class OrderDetailPage implements OnInit {
  private readonly orderService = inject(OrderAdminService);
  private readonly authService = inject(AuthService);
  private readonly confirmService = inject(ConfirmService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly dialog = inject(Dialog);
  private readonly currency = new CurrencyPipe(inject(LOCALE_ID));
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly statusLabels = ORDER_STATUS_LABELS;
  protected readonly paymentStatusLabels = PAYMENT_STATUS_LABELS;
  protected readonly canChange = computed(() =>
    this.authService.hasPermission('ROLE_UPDATE_ORDER_STATUS'),
  );
  protected readonly canSeePayments = computed(() =>
    this.authService.hasPermission('ROLE_SEARCH_PAYMENT'),
  );

  protected readonly order = signal<Order | null>(null);
  protected readonly payments = signal<Payment[]>([]);
  protected readonly history = signal<OrderStatusChangeAdmin[]>([]);
  protected readonly busy = signal(false);
  protected readonly historyHasMore = signal(false);
  protected readonly historyLoading = signal(false);
  protected readonly paymentsHasMore = signal(false);
  protected readonly paymentsLoading = signal(false);

  private historyNext = 0;
  private paymentsNext = 0;
  // cancela a requisição anterior, para uma página atrasada não se misturar com a recarga
  private historyRequest?: Subscription;
  private paymentsRequest?: Subscription;

  protected readonly targets = computed(() => {
    const order = this.order();

    return order ? ADMIN_ORDER_TRANSITIONS[order.status] : [];
  });

  protected readonly deadline = computed(() => {
    const order = this.order();

    return order?.status === 'AWAITING_PAYMENT' ? paymentDeadline(order.createdAt) : null;
  });

  ngOnInit(): void {
    this.loadOrder();
    this.loadHistory();
    this.loadPayments();
  }

  protected canConfirm(payment: Payment): boolean {
    return this.canChange() && payment.method === 'PIX' && payment.status === 'PENDING';
  }

  protected async confirmPayment(payment: Payment): Promise<void> {
    const amount = this.currency.transform(payment.amount, 'BRL', 'symbol', '1.0-0');

    const confirmed = await this.confirmService.ask({
      title: 'Confirmar recebimento?',
      message: `Confirmar que o PIX de ${amount} foi recebido?`,
      confirmLabel: 'Confirmar recebimento',
    });

    if (!confirmed) {
      return;
    }

    this.busy.set(true);

    this.orderService.confirmPayment(payment.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.loadOrder();
        this.loadHistory();
        this.loadPayments();
      },
      error: (error) => {
        this.busy.set(false);
        this.errorHandler.handle(error);
      },
    });
  }

  protected async changeStatus(order: Order): Promise<void> {
    const data: StatusDialogData = {
      title: 'Alterar status do pedido',
      current: order.status,
      options: this.targets().map((status) => ({
        value: status,
        label: ORDER_STATUS_LABELS[status],
      })),
      submit: (result) =>
        this.orderService.changeStatus(order.id, {
          status: result.status as OrderStatus,
          notes: result.notes,
        }),
    };

    const ref = this.dialog.open(StatusDialogComponent, { data });
    const result = await firstValueFrom(ref.closed);

    if (result) {
      this.loadOrder();
      this.loadHistory();
      this.loadPayments();
    }
  }

  protected describe(change: OrderStatusChangeAdmin): string {
    const next = ORDER_STATUS_LABELS[change.newStatus];

    if (!change.previousStatus) {
      return next;
    }

    return `${ORDER_STATUS_LABELS[change.previousStatus]} → ${next}`;
  }

  private loadOrder(): void {
    this.orderService.get(this.id).subscribe({
      next: (order) => this.order.set(order),
      error: (error) => this.errorHandler.handle(error),
    });
  }

  protected loadMoreHistory(): void {
    this.loadHistory(false);
  }

  protected loadMorePayments(): void {
    this.loadPayments(false);
  }

  // reset = true recarrega a primeira página (após uma ação); false acrescenta a próxima
  private loadHistory(reset = true): void {
    if (!reset && this.historyLoading()) {
      return;
    }

    this.historyRequest?.unsubscribe();
    const page = reset ? 0 : this.historyNext;
    this.historyLoading.set(true);

    // a API já devolve o mais recente primeiro
    this.historyRequest = this.orderService.history(this.id, page, PAGE_SIZE).subscribe({
      next: (result) => {
        this.history.update((current) =>
          reset ? result.content : [...current, ...result.content],
        );
        this.historyHasMore.set(result.page.number + 1 < result.page.totalPages);
        this.historyNext = page + 1;
        this.historyLoading.set(false);
      },
      error: (error) => {
        this.historyLoading.set(false);
        this.errorHandler.handle(error);
      },
    });
  }

  private loadPayments(reset = true): void {
    // sem a permissão a API devolveria 403, então nem pedimos
    if (!this.canSeePayments() || (!reset && this.paymentsLoading())) {
      return;
    }

    this.paymentsRequest?.unsubscribe();
    const page = reset ? 0 : this.paymentsNext;
    this.paymentsLoading.set(true);

    this.paymentsRequest = this.orderService.payments(this.id, page, PAGE_SIZE).subscribe({
      next: (result) => {
        this.payments.update((current) =>
          reset ? result.content : [...current, ...result.content],
        );
        this.paymentsHasMore.set(result.page.number + 1 < result.page.totalPages);
        this.paymentsNext = page + 1;
        this.paymentsLoading.set(false);
      },
      error: (error) => {
        this.paymentsLoading.set(false);
        this.errorHandler.handle(error);
      },
    });
  }
}
