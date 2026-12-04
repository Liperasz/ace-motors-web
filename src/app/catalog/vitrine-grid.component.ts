import { CurrencyPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StageComponent } from '../shared/stage/stage.component';
import { Category, ProductSummary } from './catalog.models';
import { coverOf } from './product.service';
import { isDoubleTile } from './vitrine-layout';

/** Item da vitrine; as categorias só vêm quando a listagem usa o formato completo. */
export type VitrineItem = ProductSummary & { categories?: Category[] };

const BRAND_PREFIX = /^Ace\s+/i;

@Component({
  selector: 'am-vitrine-grid',
  imports: [CurrencyPipe, RouterLink, StageComponent],
  templateUrl: './vitrine-grid.component.html',
  styleUrl: './vitrine-grid.component.scss',
})
export class VitrineGridComponent {
  readonly products = input.required<VitrineItem[]>();
  readonly types = input<Category[]>([]);
  readonly technologies = input<Category[]>([]);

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
