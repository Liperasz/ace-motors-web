import { Category, Product } from '../catalog/catalog.models';

export interface CorridorSection {
  type: Category;
  startIndex: number;
}

export interface Corridor {
  items: Product[];
  sections: CorridorSection[];
  startIndex: number;
}

const VISIBLE_STATUSES = ['ACTIVE', 'OUT_OF_STOCK'];

const byPrice = (first: Product, second: Product): number => first.price - second.price;

/** Monta o corredor da home: veículos à venda agrupados por tipo, do mais barato ao mais caro. */
export function buildCorridor(products: Product[], types: Category[]): Corridor {
  const visible = products.filter((product) => VISIBLE_STATUSES.includes(product.status));

  // separa os veículos pelo tipo; quem não tem tipo conhecido vai para o fim
  const groups = new Map<number, Product[]>();
  const unknown: Product[] = [];

  for (const product of visible) {
    const type = types.find((candidate) =>
      product.categories.some((category) => category.id === candidate.id),
    );

    if (!type) {
      unknown.push(product);

      continue;
    }

    groups.set(type.id, [...(groups.get(type.id) ?? []), product]);
  }

  const orderedTypes = types
    .filter((type) => groups.has(type.id))
    .sort((first, second) => compareTypes(first, second, groups));

  const items: Product[] = [];
  const sections: CorridorSection[] = [];

  for (const type of orderedTypes) {
    sections.push({ type, startIndex: items.length });
    items.push(...groups.get(type.id)!.sort(byPrice));
  }

  items.push(...unknown.sort(byPrice));

  return { items, sections, startIndex: mostExpensiveIndex(items) };
}

// usa a ordem de exibição quando existe; sem ela, vence o grupo de veículo mais barato
function compareTypes(first: Category, second: Category, groups: Map<number, Product[]>): number {
  if (first.displayOrder !== undefined && second.displayOrder !== undefined) {
    return first.displayOrder - second.displayOrder;
  }

  if (first.displayOrder !== undefined) {
    return -1;
  }

  if (second.displayOrder !== undefined) {
    return 1;
  }

  return cheapestPrice(groups.get(first.id)!) - cheapestPrice(groups.get(second.id)!);
}

function cheapestPrice(products: Product[]): number {
  return Math.min(...products.map((product) => product.price));
}

function mostExpensiveIndex(items: Product[]): number {
  let best = 0;

  items.forEach((item, index) => {
    if (item.price > items[best].price) {
      best = index;
    }
  });

  return best;
}
