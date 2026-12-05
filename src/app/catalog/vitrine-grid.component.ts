import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RevealDirective } from '../shared/motion/reveal.directive';
import { markVehicleMorph } from '../shared/motion/vehicle-morph';
import { StageComponent } from '../shared/stage/stage.component';
import { Category, ProductSummary } from './catalog.models';
import { coverOf } from './product.service';
import { isDoubleTile } from './vitrine-layout';

/** Item da vitrine; as categorias só vêm quando a listagem usa o formato completo. */
export type VitrineItem = ProductSummary & { categories?: Category[] };

const BRAND_PREFIX = /^Ace\s+/i;

@Component({
  selector: 'am-vitrine-grid',
  imports: [CurrencyPipe, RouterLink, StageComponent, RevealDirective],
  templateUrl: './vitrine-grid.component.html',
  styleUrl: './vitrine-grid.component.scss',
})
export class VitrineGridComponent {
  readonly products = input.required<VitrineItem[]>();
  readonly types = input<Category[]>([]);
  readonly technologies = input<Category[]>([]);

  /** Vitrine escolhida: o palco dela "viaja" até a página do veículo na transição. */
  protected readonly chosen = signal<number | null>(null);

  protected readonly tiles = computed(() =>
    this.products().map((product, index) => ({
      product,
      double: isDoubleTile(index),
      name: product.name.replace(BRAND_PREFIX, ''),
      cover: coverOf(product),
      soldOut: product.status === 'OUT_OF_STOCK',
      subtitle: this.subtitleOf(product),
    })),
  );

  protected choose(id: number): void {
    this.chosen.set(id);
  }

  protected markMorph(): void {
    markVehicleMorph();
  }

  // a luz da vitrine se inclina na direção do cursor (só variáveis CSS, sem re-render)
  protected onPointerMove(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') {
      return;
    }

    const tile = event.currentTarget as HTMLElement;
    const bounds = tile.getBoundingClientRect();

    tile.style.setProperty('--light-x', ((event.clientX - bounds.left) / bounds.width).toFixed(3));
  }

  // tipo e tecnologia, na ordem em que aparecem na vitrine
  private subtitleOf(product: VitrineItem): string[] {
    if (!product.categories) {
      return [];
    }

    const ids = new Set(product.categories.map((category) => category.id));

    return [...this.types(), ...this.technologies()]
      .filter((category) => ids.has(category.id))
      .map((category) => category.name);
  }
}
