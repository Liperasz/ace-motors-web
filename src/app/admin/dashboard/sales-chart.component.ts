import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  input,
  viewChild,
} from '@angular/core';
import {
  ArcElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  DoughnutController,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';

// registra apenas o que os gráficos usam, para o chunk não carregar o Chart.js inteiro
Chart.register(
  LineController,
  LineElement,
  PointElement,
  DoughnutController,
  ArcElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Filler,
);

export type SalesChartType = 'line' | 'doughnut';

const GOLD = '#CFAE5E';
const GRID = 'rgba(250, 250, 250, 0.08)';
const LABEL = 'rgba(250, 250, 250, 0.66)';
const FONT = { family: 'Jost, Futura, sans-serif', size: 12 };

// fatias do donut: dourados, azuis e brancos da paleta; os tons mais escuros ficam por último,
// porque quase somem no fundo escuro do painel
const SLICE_COLORS = [
  '#CFAE5E',
  '#6F86BF',
  '#F3E1A6',
  '#3B5288',
  '#B8913F',
  '#FAFAFA',
  '#8C6A2B',
  '#1B2A4E',
];

const money = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});

/** Gráfico de linha ou donut do painel, com uma tabela escondida para leitores de tela. */
@Component({
  selector: 'am-sales-chart',
  imports: [CurrencyPipe],
  templateUrl: './sales-chart.component.html',
  styleUrl: './sales-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalesChartComponent implements OnDestroy {
  readonly type = input.required<SalesChartType>();
  readonly labels = input.required<string[]>();
  readonly values = input.required<number[]>();
  readonly ariaLabel = input.required<string>();
  readonly emptyText = input('Nenhuma venda no período.');

  // sem venda nenhuma o gráfico vira só um eixo vazio: a mensagem fica no lugar dele
  protected readonly empty = computed(() => this.values().every((value) => value === 0));

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart: Chart<'line' | 'doughnut'> | null = null;
  private chartType: SalesChartType | null = null;

  constructor() {
    effect(() => this.render(this.type(), this.labels(), this.values()));
  }

  // a mesma cor da fatia no gráfico, para a legenda casar com a rosca
  protected colorOf(index: number): string {
    return SLICE_COLORS[index % SLICE_COLORS.length];
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
    this.chart = null;
  }

  private render(type: SalesChartType, labels: string[], values: number[]): void {
    // trocar o tipo exige um gráfico novo; só os dados mudando basta atualizar
    if (this.chart && this.chartType !== type) {
      this.chart.destroy();
      this.chart = null;
    }

    if (this.chart) {
      this.chart.data.labels = labels;
      this.chart.data.datasets[0].data = values;
      this.chart.update();

      return;
    }

    const canvas = this.canvas().nativeElement;

    // sem contexto 2d (ex.: jsdom) não há o que desenhar; a tabela escondida segue valendo
    if (!canvas.getContext('2d')) {
      return;
    }

    this.chart = new Chart(
      canvas,
      type === 'line' ? this.lineConfig(labels, values) : this.donutConfig(labels, values),
    );
    this.chartType = type;
  }

  private lineConfig(labels: string[], values: number[]): ChartConfiguration<'line'> {
    return {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            data: values,
            borderColor: GOLD,
            borderWidth: 2,
            pointBackgroundColor: GOLD,
            pointRadius: 3,
            // curva suave que não passa dos pontos: venda nunca aparece abaixo de zero
            tension: 0.25,
            cubicInterpolationMode: 'monotone',
            fill: true,
            // degradê do dourado suave até transparente, medido pela área do gráfico
            backgroundColor: (context) => {
              const { ctx, chartArea } = context.chart;

              if (!chartArea) {
                return 'transparent';
              }

              const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);

              gradient.addColorStop(0, 'rgba(207, 174, 94, 0.28)');
              gradient.addColorStop(1, 'rgba(207, 174, 94, 0)');

              return gradient;
            },
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { tooltip: { callbacks: { label: (item) => money.format(Number(item.raw)) } } },
        scales: {
          x: { grid: { color: GRID }, ticks: { color: LABEL, font: FONT } },
          y: {
            min: 0,
            grid: { color: GRID },
            // só valores inteiros: com frações (0,2, 0,4...) a moeda sem centavos repetiria "R$ 1"
            ticks: {
              color: LABEL,
              font: FONT,
              precision: 0,
              callback: (value) => money.format(Number(value)),
            },
          },
        },
      },
    };
  }

  private donutConfig(labels: string[], values: number[]): ChartConfiguration<'doughnut'> {
    return {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: (context) => SLICE_COLORS[context.dataIndex % SLICE_COLORS.length],
            borderColor: '#121212',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          tooltip: {
            callbacks: { label: (item) => `${item.label}: ${money.format(Number(item.raw))}` },
          },
        },
      },
    };
  }
}
