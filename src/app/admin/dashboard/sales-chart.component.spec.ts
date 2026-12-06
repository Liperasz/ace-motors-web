import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SalesChartComponent } from './sales-chart.component';

// Chart falso: registra as construções e deixa os testes inspecionarem a configuração
const chartMock = vi.hoisted(() => {
  const instances: {
    config: any;
    data: { labels: string[]; datasets: { data: number[] }[] };
    update: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
  }[] = [];

  class FakeChart {
    static register = vi.fn();
    data: { labels: string[]; datasets: { data: number[] }[] };
    update = vi.fn();
    destroy = vi.fn();

    constructor(
      public canvas: HTMLCanvasElement,
      public config: any,
    ) {
      this.data = config.data;
      instances.push(this as never);
    }
  }

  return { instances, FakeChart };
});

vi.mock('chart.js', () => {
  const noop = class {};

  return {
    Chart: chartMock.FakeChart,
    ArcElement: noop,
    CategoryScale: noop,
    DoughnutController: noop,
    Filler: noop,
    LineController: noop,
    LineElement: noop,
    LinearScale: noop,
    PointElement: noop,
    Tooltip: noop,
  };
});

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
  let hasContext: boolean;

  beforeEach(() => {
    hasContext = true;
    chartMock.instances.length = 0;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() =>
      hasContext ? ({} as CanvasRenderingContext2D) : null,
    );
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

  it('shows a legend with the slice colors only for the doughnut', () => {
    const fixture = create();

    expect(fixture.nativeElement.querySelector('.legend')).toBeNull();

    fixture.componentInstance.type.set('doughnut');
    fixture.detectChanges();

    const items = Array.from(
      fixture.nativeElement.querySelectorAll('.legend__item'),
    ) as HTMLElement[];

    expect(items.map((item) => item.querySelector('.legend__label')?.textContent)).toEqual([
      '01/12',
      '02/12',
    ]);
    expect(items[0].querySelector<HTMLElement>('.legend__swatch')!.style.background).not.toBe('');
  });

  it('renders a visually hidden table with the same data', () => {
    const fixture = create();
    const table = fixture.nativeElement.querySelector('.visually-hidden table') as HTMLElement;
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

  it('builds the line chart once with the gold theme', () => {
    create();

    expect(chartMock.instances.length).toBe(1);

    const { config } = chartMock.instances[0];

    expect(config.type).toBe('line');
    expect(config.data.labels).toEqual(['01/12', '02/12']);
    expect(config.data.datasets[0].data).toEqual([100, 250]);
    expect(config.data.datasets[0].borderColor).toBe('#CFAE5E');
  });

  it('updates the same chart when only the data changes', () => {
    const fixture = create();

    fixture.componentInstance.labels.set(['03/12']);
    fixture.componentInstance.values.set([40]);
    fixture.detectChanges();

    const [chart] = chartMock.instances;

    expect(chartMock.instances.length).toBe(1);
    expect(chart.data.labels).toEqual(['03/12']);
    expect(chart.data.datasets[0].data).toEqual([40]);
    expect(chart.update).toHaveBeenCalled();
    expect(chart.destroy).not.toHaveBeenCalled();
  });

  it('rebuilds as a doughnut when the type changes', () => {
    const fixture = create();

    fixture.componentInstance.type.set('doughnut');
    fixture.detectChanges();

    expect(chartMock.instances.length).toBe(2);
    expect(chartMock.instances[0].destroy).toHaveBeenCalledTimes(1);
    expect(chartMock.instances[1].config.type).toBe('doughnut');
  });

  it('destroys the chart when the component is destroyed', () => {
    const fixture = create();

    fixture.destroy();

    expect(chartMock.instances[0].destroy).toHaveBeenCalledTimes(1);
  });

  it('shows the empty message instead of the chart when every value is zero', () => {
    const fixture = create();

    fixture.componentInstance.values.set([0, 0]);
    fixture.detectChanges();

    const canvas = fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
    const message = fixture.nativeElement.querySelector('.chart__empty') as HTMLElement;

    expect(message.textContent?.trim()).toBe('Nenhuma venda no período.');
    expect(canvas.classList).toContain('chart__canvas--hidden');
  });

  it('shows the empty message and no legend for a doughnut without data', () => {
    const fixture = create();

    fixture.componentInstance.type.set('doughnut');
    fixture.componentInstance.labels.set([]);
    fixture.componentInstance.values.set([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.chart__empty')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.legend')).toBeNull();
  });

  it('shows the chart again once there are sales', () => {
    const fixture = create();

    fixture.componentInstance.values.set([0, 0]);
    fixture.detectChanges();
    fixture.componentInstance.values.set([0, 90]);
    fixture.detectChanges();

    const canvas = fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;

    expect(fixture.nativeElement.querySelector('.chart__empty')).toBeNull();
    expect(canvas.classList).not.toContain('chart__canvas--hidden');
  });

  it('only draws whole numbers on the value axis', () => {
    create();

    expect(chartMock.instances[0].config.options.scales.y.ticks.precision).toBe(0);
  });

  it('formats the tooltip and axis values in BRL', () => {
    create();

    const { config } = chartMock.instances[0];
    const tooltip = config.options.plugins.tooltip.callbacks.label({ raw: 1234 });
    const tick = config.options.scales.y.ticks.callback(1234);

    expect(tooltip.replace(/\s/g, ' ')).toBe('R$ 1.234');
    expect(tick.replace(/\s/g, ' ')).toBe('R$ 1.234');
  });

  it('labels the doughnut tooltip with the category name', () => {
    const fixture = TestBed.createComponent(HostComponent);

    fixture.componentInstance.type.set('doughnut');
    fixture.detectChanges();

    const { config } = chartMock.instances[0];
    const label = config.options.plugins.tooltip.callbacks.label({ label: 'Sedan', raw: 500 });

    expect(label.replace(/\s/g, ' ')).toBe('Sedan: R$ 500');
  });

  it('survives a canvas without 2d context and switching type', () => {
    hasContext = false;
    const fixture = create();

    fixture.componentInstance.type.set('doughnut');

    expect(() => fixture.detectChanges()).not.toThrow();
    expect(() => fixture.destroy()).not.toThrow();
    expect(chartMock.instances.length).toBe(0);
  });
});
