import { Clipboard } from '@angular/cdk/clipboard';
import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { PaymentMethod, SavedPaymentMethod } from '../account/account.models';
import { PaymentMethodService } from '../account/payment-method.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { ToastService } from '../core/toast/toast.service';
import { FieldErrorComponent } from '../shared/field-error/field-error.component';
import { paymentDeadline, remainingMs } from '../shared/deadline';
import { cardNumber } from '../shared/validators';
import { Order, Payment, PaymentRequest } from './orders.models';
import { PaymentService } from './payment.service';

const CLOCK_INTERVAL_MS = 30_000;
const OTHER_CARD = 'other';
const DECLINED_MESSAGE = 'O cartão foi recusado. Confira o número ou escolha outra forma.';

const METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: 'PIX', label: 'PIX' },
  { value: 'CREDIT_CARD', label: 'Cartão de crédito' },
  { value: 'DEBIT_CARD', label: 'Cartão de débito' },
];

/** Etapa de pagamento de um pedido: PIX, cartões, formas salvas e prazo de 1 hora. */
@Component({
  selector: 'am-payment-step',
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe, FieldErrorComponent],
  templateUrl: './payment-step.component.html',
  styleUrl: './payment-step.component.scss',
})
export class PaymentStepComponent implements OnInit {
  private readonly paymentService = inject(PaymentService);
  private readonly paymentMethodService = inject(PaymentMethodService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly toastService = inject(ToastService);
  private readonly clipboard = inject(Clipboard);
  private readonly destroyRef = inject(DestroyRef);

  readonly order = input.required<Order>();

  readonly paid = output<Payment>();
  readonly pending = output<Payment>();

  protected readonly methodOptions = METHOD_OPTIONS;
  protected readonly otherCard = OTHER_CARD;
  protected readonly cardControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, cardNumber],
  });

  protected readonly method = signal<PaymentMethod>('PIX');
  protected readonly savedMethods = signal<SavedPaymentMethod[]>([]);
  protected readonly selectedCard = signal<number | typeof OTHER_CARD>(OTHER_CARD);
  protected readonly pixPayment = signal<Payment | null>(null);
  protected readonly messages = signal<string[]>([]);
  protected readonly submitting = signal(false);
  private readonly now = signal(Date.now());

  protected readonly deadline = computed(() => paymentDeadline(this.order().createdAt));
  protected readonly expired = computed(
    () => remainingMs(this.order().createdAt, this.now()) === 0,
  );
  protected readonly isCard = computed(() => this.method() !== 'PIX');
  protected readonly cardsOfType = computed(() =>
    this.savedMethods().filter((saved) => saved.type === this.method()),
  );

  ngOnInit(): void {
    // relógio que atualiza a linha do prazo sem depender de eventos da tela
    const timer = setInterval(() => this.now.set(Date.now()), CLOCK_INTERVAL_MS);

    this.destroyRef.onDestroy(() => clearInterval(timer));

    this.paymentService.list(this.order().id).subscribe({
      next: (payments) => {
        const openPix = payments.find(
          (payment) => payment.method === 'PIX' && payment.status === 'PENDING',
        );

        this.pixPayment.set(openPix ?? null);
      },
      error: (error) => this.errorHandler.handle(error),
    });

    this.paymentMethodService.list().subscribe({
      next: (methods) => this.savedMethods.set(methods),
      error: (error) => this.errorHandler.handle(error),
    });
  }

  protected chooseMethod(method: PaymentMethod): void {
    this.method.set(method);
    this.messages.set([]);

    // pré-seleciona o primeiro cartão salvo do tipo, se houver
    const [firstSaved] = this.cardsOfType();

    this.selectedCard.set(firstSaved?.id ?? OTHER_CARD);
  }

  protected formatCard(event: Event): void {
    const digits = (event.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 19);

    this.cardControl.setValue(digits.replace(/(\d{4})(?=\d)/g, '$1 '));
  }

  protected submit(): void {
    if (this.submitting() || this.expired()) {
      return;
    }

    const body = this.buildRequest();

    if (!body) {
      this.cardControl.markAsTouched();

      return;
    }

    this.submitting.set(true);
    this.messages.set([]);

    this.paymentService.pay(this.order().id, body).subscribe({
      next: (payment) => {
        this.submitting.set(false);
        this.handleResult(payment);
      },
      error: (error) => {
        this.submitting.set(false);
        this.messages.set(this.errorHandler.messages(error));
      },
    });
  }

  protected copyCode(): void {
    const code = this.pixPayment()?.transactionCode;

    if (code && this.clipboard.copy(code)) {
      this.toastService.show('Código copiado.');
    }
  }

  protected cancelPix(): void {
    const payment = this.pixPayment();

    if (!payment || this.submitting()) {
      return;
    }

    this.submitting.set(true);

    this.paymentService.cancelPix(payment.id).subscribe({
      next: () => {
        this.submitting.set(false);
        this.pixPayment.set(null);
      },
      error: (error) => {
        this.submitting.set(false);
        this.messages.set(this.errorHandler.messages(error));
      },
    });
  }

  private buildRequest(): PaymentRequest | null {
    const method = this.method();

    if (method === 'PIX') {
      return { method };
    }

    const selected = this.selectedCard();

    if (selected !== OTHER_CARD) {
      return { method, savedPaymentMethodId: selected };
    }

    if (this.cardControl.invalid) {
      return null;
    }

    return { method, cardNumber: this.cardControl.value.replace(/\D/g, '') };
  }

  private handleResult(payment: Payment): void {
    if (payment.status === 'APPROVED') {
      this.paid.emit(payment);
    } else if (payment.status === 'PENDING') {
      this.pixPayment.set(payment);
      this.pending.emit(payment);
    } else {
      this.messages.set([DECLINED_MESSAGE]);
    }
  }
}
