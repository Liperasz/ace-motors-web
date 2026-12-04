import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OrderStatusChange } from './orders.models';
import { OrderTimelineComponent } from './order-timeline.component';

registerLocaleData(localePt);

const HISTORY: OrderStatusChange[] = [
  {
    previousStatus: null,
    newStatus: 'AWAITING_PAYMENT',
    notes: null,
    updateTime: '2026-12-01T12:00:00',
  },
  {
    previousStatus: 'AWAITING_PAYMENT',
    newStatus: 'PAID',
    notes: 'Pagamento aprovado',
    updateTime: '2026-12-01T12:30:00',
  },
];

describe('OrderTimelineComponent', () => {
  it('renders one row per change, in order, highlighting the last', () => {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'pt-BR' }] });

    const fixture = TestBed.createComponent(OrderTimelineComponent);

    fixture.componentRef.setInput('history', HISTORY);
    fixture.detectChanges();

    const rows = Array.from(
      fixture.nativeElement.querySelectorAll('.timeline__row'),
    ) as HTMLElement[];

    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Aguardando pagamento');
    expect(rows[0].textContent).toContain('01/12/2026 12:00');
    expect(rows[1].textContent).toContain('Pago');
    expect(rows[1].textContent).toContain('Pagamento aprovado');
    expect(rows[0].classList).not.toContain('timeline__row--current');
    expect(rows[1].classList).toContain('timeline__row--current');
    expect(rows[1].querySelector('.gold-rule')).not.toBeNull();
  });
});
