import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { OrderService } from './order.service';
import { OrderSummary } from './orders.models';
import { OrdersPage } from './orders.page';

registerLocaleData(localePt);

function summary(id: number): OrderSummary {
  return {
    id,
    clientId: 1,
    clientName: 'Ana',
    status: 'PAID',
    total: 5000,
    createdAt: '2026-12-01T12:00:00',
  };
}

function pageOf(content: OrderSummary[], number: number, totalPages: number) {
  return { content, page: { size: 10, number, totalElements: 11, totalPages } };
}

describe('OrdersPage', () => {
  function setup(list: ReturnType<typeof vi.fn>) {
    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        provideRouter([]),
        { provide: OrderService, useValue: { list } },
      ],
    });

    const fixture = TestBed.createComponent(OrdersPage);

    fixture.detectChanges();

    return fixture;
  }

  it('renders the rows in Portuguese and pages with "Carregar mais"', () => {
    const list = vi
      .fn()
      .mockReturnValueOnce(of(pageOf([summary(42)], 0, 2)))
      .mockReturnValueOnce(of(pageOf([summary(41)], 1, 2)));
    const fixture = setup(list);
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Pedido nº 42');
    expect(element.textContent).toContain('01/12/2026');
    expect(element.textContent).toContain('Pago');
    expect(element.textContent).toContain('R$');

    (
      Array.from(element.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Carregar mais'),
      ) as HTMLElement
    ).click();
    fixture.detectChanges();

    expect(list).toHaveBeenLastCalledWith(1, 10);
    expect(element.textContent).toContain('Pedido nº 41');
    expect(element.textContent).not.toContain('Carregar mais');
  });

  it('shows the empty state', () => {
    const fixture = setup(vi.fn().mockReturnValue(of(pageOf([], 0, 0))));
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Você ainda não tem pedidos.');
    expect(element.textContent).toContain('Ver a coleção');
  });
});
