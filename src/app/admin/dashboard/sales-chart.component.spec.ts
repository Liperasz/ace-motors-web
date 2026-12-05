import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SalesChartComponent } from './sales-chart.component';

@Component({
  imports: [SalesChartComponent],
  template: `<am-sales-chart
    [type]="type()"
    [labels]="labels()"
    [values]="values()"
    ariaLabel="Vendas por dia"
  />`,
})
class HostComponent {
  readonly type = signal<'line' | 'doughnut'>('line');
  readonly labels = signal(['01/12', '02/12']);
  readonly values = signal([100, 250]);
}

describe('SalesChartComponent', () => {
  // o jsdom não tem canvas; o gráfico real é pulado e os testes olham a tabela escondida
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  function create() {
    const fixture = TestBed.createComponent(HostComponent);

    fixture.detectChanges();

    return fixture;
  }

  it('labels the canvas for screen readers', () => {
    const canvas = create().nativeElement.querySelector('canvas') as HTMLCanvasElement;

    expect(canvas.getAttribute('role')).toBe('img');
    expect(canvas.getAttribute('aria-label')).toBe('Vendas por dia');
  });

  it('renders a visually hidden table with the same data', () => {
    const fixture = create();
    const table = fixture.nativeElement.querySelector('table.visually-hidden') as HTMLElement;
    const cells = Array.from(table.querySelectorAll('tbody td')).map((cell) =>
      cell.textContent?.trim(),
    );

    expect(table.textContent).toContain('Vendas por dia');
    expect(cells).toEqual(['01/12', 'R$100', '02/12', 'R$250']);
  });

  it('updates the hidden table when the inputs change', () => {
    const fixture = create();

    fixture.componentInstance.labels.set(['03/12']);
    fixture.componentInstance.values.set([40]);
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('tbody tr');

    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('R$40');
  });

  it('survives a canvas without 2d context and switching type', () => {
    const fixture = create();

    fixture.componentInstance.type.set('doughnut');

    expect(() => fixture.detectChanges()).not.toThrow();
    expect(() => fixture.destroy()).not.toThrow();
  });
});
