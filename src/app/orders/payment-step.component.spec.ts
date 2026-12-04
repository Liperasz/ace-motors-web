import { registerLocaleData } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import localePt from '@angular/common/locales/pt';
import { Clipboard } from '@angular/cdk/clipboard';
import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { PaymentMethodService } from '../account/payment-method.service';
import { SavedPaymentMethod } from '../account/account.models';
import { ToastService } from '../core/toast/toast.service';
import { Order, Payment } from './orders.models';
import { PaymentStepComponent } from './payment-step.component';
import { PaymentService } from './payment.service';

registerLocaleData(localePt);

const NOW = Date.parse('2026-12-04T15:00:00Z');

function order(createdAt = '2026-12-04T14:40:00Z'): Order {
  return {
    id: 7,
    clientId: 1,
    clientName: 'Ana',
    status: 'AWAITING_PAYMENT',
    couponCode: null,
    subtotal: 1000,
    discount: 0,
    total: 1000,
    deliveryAddress: null,
    items: [],
    createdAt,
    updatedAt: createdAt,
  };
}

function payment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: 50,
    orderId: 7,
    method: 'PIX',
    status: 'PENDING',
    amount: 1000,
    transactionCode: '00020126PIXCODE',
    savedPaymentMethodId: null,
    createdAt: '2026-12-04T14:50:00Z',
    updatedAt: '2026-12-04T14:50:00Z',
    ...overrides,
  };
}

const SAVED: SavedPaymentMethod[] = [
  { id: 3, type: 'CREDIT_CARD', nickname: 'Visa pessoal', maskedData: '**** 1111', createdAt: '' },
  { id: 4, type: 'DEBIT_CARD', nickname: 'Débito', maskedData: '**** 2222', createdAt: '' },
];

describe('PaymentStepComponent', () => {
  let pay: ReturnType<typeof vi.fn>;
  let list: ReturnType<typeof vi.fn>;
  let cancelPix: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<PaymentStepComponent>;
  let element: HTMLElement;

  async function setup(current: Order = order(), existing: Payment[] = []) {
    list.mockReturnValue(of(existing));
    fixture = TestBed.createComponent(PaymentStepComponent);
    fixture.componentRef.setInput('order', current);
    element = fixture.nativeElement;
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
  }

  function button(text: string): HTMLButtonElement | undefined {
    return Array.from(element.querySelectorAll('button')).find((candidate) =>
      candidate.textContent?.includes(text),
    );
  }

  function radio(label: string): HTMLInputElement {
    const found = Array.from(element.querySelectorAll('label')).find((candidate) =>
      candidate.textContent?.includes(label),
    );

    return found!.querySelector('input')!;
  }

  function type(value: string): void {
    const input = element.querySelector<HTMLInputElement>('input[type="text"]')!;

    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    pay = vi.fn();
    list = vi.fn();
    cancelPix = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        { provide: PaymentService, useValue: { pay, list, cancelPix } },
        { provide: PaymentMethodService, useValue: { list: () => of(SAVED) } },
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the deadline in local time and the options', async () => {
    await setup();

    expect(element.textContent).toMatch(/Seu pedido está reservado até \d{2}:\d{2}\./);
    expect(element.querySelector('[role="radiogroup"]')).not.toBeNull();
    expect(button('Pagar')?.textContent).toContain('R$');
  });

  it('hides the options and the pay button once the deadline has passed', async () => {
    await setup(order('2026-12-04T13:00:00Z'));

    expect(element.textContent).toContain('O prazo de pagamento terminou.');
    expect(button('Pagar')).toBeUndefined();
    expect(element.querySelector('[role="radiogroup"]')).toBeNull();
  });

  it('switches to the expired message when the clock reaches the deadline', async () => {
    await setup(order('2026-12-04T14:40:00Z'));

    await vi.advanceTimersByTimeAsync(41 * 60_000);
    fixture.detectChanges();

    expect(element.textContent).toContain('O prazo de pagamento terminou.');
    expect(button('Pagar')).toBeUndefined();
  });

  it('sends the card number as digits only', async () => {
    pay.mockReturnValue(of(payment({ method: 'CREDIT_CARD', status: 'APPROVED' })));
    await setup();
    radio('Cartão de crédito').click();
    fixture.detectChanges();
    radio('Outro cartão').click();
    fixture.detectChanges();
    type('4111111111111111');

    expect(element.querySelector<HTMLInputElement>('input[type="text"]')!.value).toBe(
      '4111 1111 1111 1111',
    );

    button('Pagar')!.click();

    expect(pay).toHaveBeenCalledWith(7, { method: 'CREDIT_CARD', cardNumber: '4111111111111111' });
  });

  it('sends only the saved method id when one is chosen', async () => {
    pay.mockReturnValue(of(payment({ method: 'CREDIT_CARD', status: 'APPROVED' })));
    await setup();
    radio('Cartão de crédito').click();
    fixture.detectChanges();

    expect(element.textContent).toContain('Usar Visa pessoal · **** 1111');
    expect(element.textContent).not.toContain('Usar Débito');

    radio('Usar Visa pessoal').click();
    fixture.detectChanges();
    button('Pagar')!.click();

    expect(pay).toHaveBeenCalledWith(7, { method: 'CREDIT_CARD', savedPaymentMethodId: 3 });
  });

  it('emits paid when the payment is approved', async () => {
    const approved = payment({ method: 'CREDIT_CARD', status: 'APPROVED' });
    pay.mockReturnValue(of(approved));
    await setup();
    const paid = vi.fn();
    fixture.componentInstance.paid.subscribe(paid);
    radio('Cartão de crédito').click();
    fixture.detectChanges();
    radio('Usar Visa pessoal').click();
    fixture.detectChanges();
    button('Pagar')!.click();

    expect(paid).toHaveBeenCalledWith(approved);
  });

  it('makes one request for two quick clicks', async () => {
    const response = new Subject<Payment>();
    pay.mockReturnValue(response);
    await setup();

    button('Pagar')!.click();
    button('Pagar')!.click();

    expect(pay).toHaveBeenCalledTimes(1);
    expect(pay).toHaveBeenCalledWith(7, { method: 'PIX' });
  });

  it('keeps the form with a message when the card is declined', async () => {
    pay.mockReturnValue(of(payment({ method: 'CREDIT_CARD', status: 'DECLINED' })));
    await setup();
    radio('Cartão de crédito').click();
    fixture.detectChanges();
    radio('Usar Visa pessoal').click();
    fixture.detectChanges();
    button('Pagar')!.click();
    fixture.detectChanges();

    expect(element.textContent).toContain(
      'O cartão foi recusado. Confira o número ou escolha outra forma.',
    );
    expect(button('Pagar')?.disabled).toBe(false);
  });

  it('shows the API message and re-enables the button when the request fails', async () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: [{ userMessage: 'O prazo de pagamento terminou.' }],
    });
    pay.mockReturnValue(throwError(() => error));
    await setup();

    button('Pagar')!.click();
    fixture.detectChanges();

    expect(element.querySelector('.form-error')?.textContent).toContain(
      'O prazo de pagamento terminou.',
    );
    expect(button('Pagar')?.disabled).toBe(false);
  });

  it('opens the pix panel and emits pending after a PIX payment', async () => {
    const pending = payment();
    pay.mockReturnValue(of(pending));
    await setup();
    const pendingSpy = vi.fn();
    fixture.componentInstance.pending.subscribe(pendingSpy);

    button('Pagar')!.click();
    fixture.detectChanges();

    expect(pendingSpy).toHaveBeenCalledWith(pending);
    expect(element.querySelector('.pix-code')?.textContent).toContain('00020126PIXCODE');
    expect(element.textContent).toContain(
      'Assim que o PIX for confirmado, seu pedido segue para preparação.',
    );
  });

  it('opens straight in the pix panel when a pending PIX already exists', async () => {
    await setup(order(), [payment()]);

    expect(element.querySelector('.pix-code')?.textContent).toContain('00020126PIXCODE');
    expect(button('Pagar')).toBeUndefined();
  });

  it('copies the code and shows a toast', async () => {
    await setup(order(), [payment()]);
    const copy = vi.spyOn(TestBed.inject(Clipboard), 'copy').mockReturnValue(true);
    const toast = vi.spyOn(TestBed.inject(ToastService), 'show');

    button('Copiar código')!.click();

    expect(copy).toHaveBeenCalledWith('00020126PIXCODE');
    expect(toast).toHaveBeenCalledWith('Código copiado.');
  });

  it('cancels the pix and brings the options back', async () => {
    cancelPix.mockReturnValue(of(payment({ status: 'DECLINED' })));
    await setup(order(), [payment()]);

    button('Cancelar PIX')!.click();
    fixture.detectChanges();

    expect(cancelPix).toHaveBeenCalledWith(50);
    expect(element.querySelector('.pix-code')).toBeNull();
    expect(button('Pagar')).toBeDefined();
  });
});
