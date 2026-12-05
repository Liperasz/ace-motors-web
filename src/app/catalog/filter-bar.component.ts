import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { Component, computed, effect, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, map } from 'rxjs';
import { Category, ProductFilter } from './catalog.models';

const SEARCH_DEBOUNCE_MS = 300;

// preço curto para o gatilho, como "R$ 2 mi"
const SHORT_PRICE = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
});

type SelectKey = 'typeId' | 'technologyId';
type PanelKey = SelectKey | 'price';

/** Barra de filtros da coleção: busca, tipo, tecnologia, faixa de preço e contagem. */
@Component({
  selector: 'am-filter-bar',
  imports: [CdkConnectedOverlay, CdkOverlayOrigin],
  templateUrl: './filter-bar.component.html',
  styleUrl: './filter-bar.component.scss',
})
export class FilterBarComponent {
  readonly filter = input.required<ProductFilter>();
  readonly types = input<Category[]>([]);
  readonly technologies = input<Category[]>([]);
  readonly total = input<number | null>(null);

  /** Emite o filtro inteiro já com a mudança aplicada. */
  readonly filterChange = output<ProductFilter>();

  protected readonly openPanel = signal<PanelKey | null>(null);
  protected readonly minDraft = signal('');
  protected readonly maxDraft = signal('');

  protected readonly selects = computed(() => [
    {
      key: 'typeId' as const,
      label: 'Tipo',
      options: this.types(),
      selectedId: this.filter().typeId,
    },
    {
      key: 'technologyId' as const,
      label: 'Tecnologia',
      options: this.technologies(),
      selectedId: this.filter().technologyId,
    },
  ]);

  protected readonly hasPrice = computed(
    () => this.filter().minPrice !== undefined || this.filter().maxPrice !== undefined,
  );

  protected readonly hasFilters = computed(() =>
    Object.values(this.filter()).some((value) => value !== undefined && value !== ''),
  );

  // o gatilho de preço mostra a faixa escolhida, de forma curta
  protected readonly priceLabel = computed(() => {
    const { minPrice, maxPrice } = this.filter();
    const short = (value: number) => SHORT_PRICE.format(value);

    if (minPrice !== undefined && maxPrice !== undefined) {
      return `${short(minPrice)} a ${short(maxPrice)}`;
    }

    if (minPrice !== undefined) {
      return `A partir de ${short(minPrice)}`;
    }

    if (maxPrice !== undefined) {
      return `Até ${short(maxPrice)}`;
    }

    return 'Preço';
  });

  private readonly typedName = new Subject<string>();

  constructor() {
    // espera o visitante parar de digitar antes de refazer a busca
    this.typedName
      .pipe(
        debounceTime(SEARCH_DEBOUNCE_MS),
        map((name) => name.trim()),
        takeUntilDestroyed(),
      )
      .subscribe((name) => this.searchFor(name));

    // mantém os campos de preço em dia com a URL
    effect(() => {
      this.minDraft.set(this.filter().minPrice?.toString() ?? '');
      this.maxDraft.set(this.filter().maxPrice?.toString() ?? '');
    });
  }

  protected onSearch(event: Event): void {
    this.typedName.next((event.target as HTMLInputElement).value);
  }

  protected toggle(panel: PanelKey): void {
    this.openPanel.update((current) => (current === panel ? null : panel));
  }

  protected close(): void {
    this.openPanel.set(null);
  }

  protected selectedName(options: Category[], selectedId: number | undefined): string | null {
    return options.find((option) => option.id === selectedId)?.name ?? null;
  }

  protected choose(key: SelectKey, id: number | undefined): void {
    this.apply({ [key]: id });
    this.close();
  }

  protected applyPrice(): void {
    this.apply({
      minPrice: this.toPrice(this.minDraft()),
      maxPrice: this.toPrice(this.maxDraft()),
    });
    this.close();
  }

  protected clearAll(): void {
    this.filterChange.emit({});
    this.close();
  }

  protected clearPrice(): void {
    this.apply({ minPrice: undefined, maxPrice: undefined });
    this.close();
  }

  // ignora quando o texto já é o da busca atual (por exemplo, após limpar os filtros)
  private searchFor(name: string): void {
    if (name === (this.filter().name ?? '')) {
      return;
    }

    this.apply({ name: name || undefined });
  }

  private apply(change: ProductFilter): void {
    this.filterChange.emit({ ...this.filter(), ...change });
  }

  private toPrice(text: string): number | undefined {
    const value = Number(text);

    return text.trim() !== '' && Number.isFinite(value) && value >= 0 ? value : undefined;
  }
}
