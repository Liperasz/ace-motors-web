import { Dialog } from '@angular/cdk/dialog';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, LOCALE_ID, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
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

// tamanho máximo de página da API: traz a lista inteira de uma vez
const LIST_SIZE = 2000;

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

  private loadHistory(): void {
    this.orderService.history(this.id, 0, LIST_SIZE).subscribe({
      // mais recente primeiro
      next: (page) =>
        this.history.set(
          [...page.content].sort((a, b) => Date.parse(b.updateTime) - Date.parse(a.updateTime)),
        ),
      error: (error) => this.errorHandler.handle(error),
    });
  }

  private loadPayments(): void {
    // sem a permissão a API devolveria 403, então nem pedimos
    if (!this.canSeePayments()) {
      return;
    }

    this.orderService.payments(this.id).subscribe({
      next: (payments) => this.payments.set(payments),
      error: (error) => this.errorHandler.handle(error),
    });
  }
}
