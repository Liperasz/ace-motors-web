import { Dialog } from '@angular/cdk/dialog';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom, forkJoin } from 'rxjs';
import { ConfirmService } from '../core/confirm/confirm.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { RevealDirective } from '../shared/motion/reveal.directive';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';
import { remainingMs } from '../shared/deadline';
import { FieldErrorComponent } from '../shared/field-error/field-error.component';
import { OrderTimelineComponent } from './order-timeline.component';
import { OrderService } from './order.service';
import { ORDER_STATUS_LABELS, Order, OrderItem, OrderStatusChange } from './orders.models';
import { PaymentStepComponent } from './payment-step.component';
import {
  ReviewDialogComponent,
  ReviewDialogData,
  ReviewDialogResult,
} from './review-dialog.component';
import { ReviewService } from './review.service';

const RETURN_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const REASON_MAX_LENGTH = 200;

@Component({
  selector: 'am-order-detail-page',
  imports: [
    RouterLink,
    CurrencyPipe,
    DatePipe,
    ReactiveFormsModule,
    FieldErrorComponent,
    OrderTimelineComponent,
    PaymentStepComponent,
    PageHeadingComponent,
    RevealDirective,
  ],
  templateUrl: './order-detail.page.html',
  styleUrl: './order-detail.page.scss',
})
export class OrderDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly orderService = inject(OrderService);
  private readonly confirmService = inject(ConfirmService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly reviewService = inject(ReviewService);
  private readonly dialog = inject(Dialog);

  protected readonly labels = ORDER_STATUS_LABELS;
  protected readonly reasonMaxLength = REASON_MAX_LENGTH;
  protected readonly reasonControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(REASON_MAX_LENGTH)],
  });

  protected readonly order = signal<Order | null>(null);
  protected readonly history = signal<OrderStatusChange[]>([]);
  protected readonly returnFormOpen = signal(false);
  protected readonly busy = signal(false);
  protected readonly messages = signal<string[]>([]);

  protected readonly canPay = computed(() => {
    const order = this.order();

    return order?.status === 'AWAITING_PAYMENT' && remainingMs(order.createdAt) > 0;
  });

  // prazo de devolução: 7 dias a partir da entrada de entrega no histórico
  protected readonly returnDeadline = computed(() => {
    const delivered = this.history()
      .filter((change) => change.newStatus === 'DELIVERED')
      .at(-1);

    if (this.order()?.status !== 'DELIVERED' || !delivered) {
      return null;
    }

    return new Date(Date.parse(delivered.updateTime) + RETURN_WINDOW_MS);
  });

  protected readonly returnOpen = computed(() => {
    const deadline = this.returnDeadline();

    return deadline !== null && deadline.getTime() > Date.now();
  });

  private orderId = 0;

  ngOnInit(): void {
    this.orderId = Number(this.route.snapshot.paramMap.get('id'));
    this.reload();
  }

  protected reload(): void {
    forkJoin([
      this.orderService.get(this.orderId),
      this.orderService.history(this.orderId),
    ]).subscribe({
      next: ([order, history]) => {
        this.order.set(order);
        this.history.set(history);
        this.returnFormOpen.set(false);
        this.reasonControl.reset();
      },
      error: (error) => this.onLoadError(error),
    });
  }

  protected async cancel(): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: 'Cancelar este pedido?',
      message: 'O pedido será cancelado e esta ação não pode ser desfeita.',
      confirmLabel: 'Cancelar pedido',
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    this.runAction(this.orderService.cancel(this.orderId));
  }

  protected submitReturn(): void {
    if (this.reasonControl.invalid) {
      this.reasonControl.markAsTouched();

      return;
    }

    this.runAction(this.orderService.requestReturn(this.orderId, this.reasonControl.value.trim()));
  }

  protected async openReview(item: OrderItem): Promise<void> {
    const review = await this.currentReview(item);

    if (review === undefined) {
      return;
    }

    const ref = this.dialog.open<ReviewDialogResult, ReviewDialogData>(ReviewDialogComponent, {
      data: { orderItemId: item.id, productName: item.productName, review },
      backdropClass: 'confirm-backdrop',
      ariaLabel: `Avaliar ${item.productName}`,
    });

    if (await firstValueFrom(ref.closed)) {
      this.reload();
    }
  }

  // busca a avaliação atual para edição; `undefined` quando a busca falha
  private async currentReview(item: OrderItem): Promise<ReviewDialogData['review'] | undefined> {
    if (item.reviewId === null) {
      return null;
    }

    try {
      return await firstValueFrom(this.reviewService.get(item.reviewId));
    } catch (error) {
      this.errorHandler.handle(error);

      return undefined;
    }
  }

  private runAction(action: ReturnType<OrderService['cancel']>): void {
    if (this.busy()) {
      return;
    }

    this.busy.set(true);
    this.messages.set([]);

    action.subscribe({
      next: () => {
        this.busy.set(false);
        this.reload();
      },
      error: (error) => {
        this.busy.set(false);
        this.messages.set(this.errorHandler.messages(error));
      },
    });
  }

  private onLoadError(error: unknown): void {
    if (error instanceof HttpErrorResponse && error.status === 404) {
      this.router.navigate(['/pagina-nao-encontrada'], { skipLocationChange: true });

      return;
    }

    this.errorHandler.handle(error);
  }
}
