import { Dialog } from '@angular/cdk/dialog';
import { registerLocaleData } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ConfirmService } from '../core/confirm/confirm.service';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { PaymentMethodService } from '../account/payment-method.service';
import { OrderDetailPage } from './order-detail.page';
import { OrderService } from './order.service';
import { Order, OrderStatus, OrderStatusChange } from './orders.models';
import { ReviewService } from './review.service';
import { PaymentService } from './payment.service';

registerLocaleData(localePt);

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

function order(status: OrderStatus, createdAt: string, reviewId: number | null = null): Order {
  return {
    id: 7,
    clientId: 1,
    clientName: 'Ana',
    status,
    couponCode: 'ACE10',
    subtotal: 1000,
    discount: 100,
    total: 900,
    deliveryAddress: 'Rua A, 10',
    items: [
      {
        id: 1,
        productId: 4,
        productName: 'Ace Altitude 600',
        quantity: 1,
        unitPrice: 1000,
        subtotal: 1000,
        reviewId,
      },
    ],
    createdAt,
    updatedAt: createdAt,
  };
}

function change(newStatus: OrderStatus, time: number): OrderStatusChange {
  return { previousStatus: null, newStatus, notes: null, updateTime: new Date(time).toISOString() };
}

describe('OrderDetailPage', () => {
  const ask = vi.fn();
  const open = vi.fn();
  const getReview = vi.fn();
  let service: Record<string, ReturnType<typeof vi.fn>>;

  function setup(current: Order, history: OrderStatusChange[]): ComponentFixture<OrderDetailPage> {
    service = {
      get: vi.fn().mockReturnValue(of(current)),
      history: vi.fn().mockReturnValue(of(history)),
      cancel: vi.fn().mockReturnValue(of(current)),
      requestReturn: vi.fn().mockReturnValue(of(current)),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['id', '7']]) } } },
        { provide: OrderService, useValue: service },
        { provide: ConfirmService, useValue: { ask } },
        { provide: Dialog, useValue: { open } },
        { provide: ReviewService, useValue: { get: getReview } },
        { provide: PaymentService, useValue: { list: () => of([]) } },
        { provide: PaymentMethodService, useValue: { list: () => of([]) } },
        { provide: ErrorHandlerService, useValue: { handle: vi.fn(), messages: () => ['erro'] } },
      ],
    });

    const fixture = TestBed.createComponent(OrderDetailPage);

    fixture.detectChanges();

    return fixture;
  }

  function button(
    fixture: ComponentFixture<OrderDetailPage>,
    text: string,
  ): HTMLButtonElement | undefined {
    return Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((entry) => entry.textContent?.includes(text));
  }

  beforeEach(() => {
    ask.mockReset();
    open.mockReset();
    getReview.mockReset();
  });

  it('shows payment step and cancel for a recent AWAITING_PAYMENT order', async () => {
    const created = new Date(Date.now() - 10 * MINUTE).toISOString();
    const fixture = setup(order('AWAITING_PAYMENT', created), [
      change('AWAITING_PAYMENT', Date.now() - 10 * MINUTE),
    ]);

    expect(fixture.nativeElement.textContent).toContain('Pedido nº 7');
    expect(fixture.nativeElement.querySelector('am-payment-step')).not.toBeNull();
    expect(button(fixture, 'Cancelar pedido')).toBeDefined();

    ask.mockResolvedValue(true);
    button(fixture, 'Cancelar pedido')!.click();
    await fixture.whenStable();

    expect(ask).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Cancelar este pedido?',
        confirmLabel: 'Cancelar pedido',
        danger: true,
      }),
    );
    expect(service['cancel']).toHaveBeenCalledWith(7);
    expect(service['get']).toHaveBeenCalledTimes(2);
  });

  it('hides the payment step after the 1 hour window', () => {
    const created = new Date(Date.now() - 120 * MINUTE).toISOString();
    const fixture = setup(order('AWAITING_PAYMENT', created), [
      change('AWAITING_PAYMENT', Date.now() - 120 * MINUTE),
    ]);

    expect(fixture.nativeElement.querySelector('am-payment-step')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Pagar');
  });

  it('requests a return within 7 days of delivery', () => {
    const created = new Date(Date.now() - 10 * DAY).toISOString();
    const fixture = setup(order('DELIVERED', created), [change('DELIVERED', Date.now() - 3 * DAY)]);

    button(fixture, 'Solicitar devolução')!.click();
    fixture.detectChanges();

    const area = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;

    area.value = 'Mudei de ideia';
    area.dispatchEvent(new Event('input'));
    button(fixture, 'Enviar pedido de devolução')!.click();

    expect(service['requestReturn']).toHaveBeenCalledWith(7, 'Mudei de ideia');
  });

  it('shows the ended message after 7 days', () => {
    const delivered = Date.now() - 8 * DAY;
    const fixture = setup(order('DELIVERED', new Date(delivered - DAY).toISOString()), [
      change('DELIVERED', delivered),
    ]);
    const end = new Date(delivered + 7 * DAY);
    const text = `O prazo de devolução terminou em ${String(end.getDate()).padStart(2, '0')}/${String(end.getMonth() + 1).padStart(2, '0')}/${end.getFullYear()}.`;

    expect(button(fixture, 'Solicitar devolução')).toBeUndefined();
    expect(fixture.nativeElement.textContent).toContain(text);
  });

  it('renders review buttons per item when delivered', () => {
    const fixture = setup(order('DELIVERED', new Date(Date.now() - DAY).toISOString(), 5), [
      change('DELIVERED', Date.now() - DAY),
    ]);

    expect(button(fixture, 'Editar avaliação')).toBeDefined();
  });

  it('opens an empty review dialog for an unreviewed item and reloads after publishing', async () => {
    const fixture = setup(order('DELIVERED', new Date(Date.now() - DAY).toISOString()), [
      change('DELIVERED', Date.now() - DAY),
    ]);

    open.mockReturnValue({ closed: of({ id: 9 }) });
    button(fixture, 'Avaliar')!.click();
    await fixture.whenStable();

    expect(open).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        data: { orderItemId: 1, productName: 'Ace Altitude 600', review: null },
      }),
    );
    expect(getReview).not.toHaveBeenCalled();
    expect(service['get']).toHaveBeenCalledTimes(2);
  });

  it('loads the current review to edit and does not reload when dismissed', async () => {
    const fixture = setup(order('DELIVERED', new Date(Date.now() - DAY).toISOString(), 5), [
      change('DELIVERED', Date.now() - DAY),
    ]);
    const current = { id: 5, rating: 4, comment: 'Bom' };

    getReview.mockReturnValue(of(current));
    open.mockReturnValue({ closed: of(undefined) });
    button(fixture, 'Editar avaliação')!.click();
    await fixture.whenStable();

    expect(getReview).toHaveBeenCalledWith(5);
    expect(open).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ data: expect.objectContaining({ review: current }) }),
    );
    expect(service['get']).toHaveBeenCalledTimes(1);
  });

  it('navigates to not found on 404', () => {
    const fixture = setup(order('PAID', new Date().toISOString()), []);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    service['get'].mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    fixture.componentInstance['reload']();

    expect(navigate).toHaveBeenCalledWith(['/pagina-nao-encontrada'], { skipLocationChange: true });
  });
});
