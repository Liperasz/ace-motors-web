import { Category, Product, ProductStatus } from '../catalog/catalog.models';
import { buildCorridor } from './corridor';

const CARS: Category = {
  id: 1,
  name: 'Carros',
  description: null,
  group: 'VEHICLE_TYPE',
  displayOrder: null,
};
const BIKES: Category = {
  id: 5,
  name: 'Motos',
  description: null,
  group: 'VEHICLE_TYPE',
  displayOrder: null,
};
const HELICOPTERS: Category = {
  id: 6,
  name: 'Helicópteros',
  description: null,
  group: 'VEHICLE_TYPE',
  displayOrder: null,
};
const MICROMOBILITY: Category = {
  id: 7,
  name: 'Micromobilidade',
  description: null,
  group: 'VEHICLE_TYPE',
  displayOrder: null,
};
const JETS: Category = {
  id: 8,
  name: 'Jatos executivos',
  description: null,
  group: 'VEHICLE_TYPE',
  displayOrder: null,
};
const BOATS: Category = {
  id: 9,
  name: 'Embarcações',
  description: null,
  group: 'VEHICLE_TYPE',
  displayOrder: null,
};
const ELECTRIC: Category = {
  id: 2,
  name: 'Elétricos',
  description: null,
  group: 'TECHNOLOGY',
  displayOrder: null,
};
const COMBUSTION: Category = {
  id: 3,
  name: 'Combustão',
  description: null,
  group: 'VEHICLE_TYPE',
  displayOrder: null,
};
const HYBRID: Category = {
  id: 4,
  name: 'Híbridos',
  description: null,
  group: 'VEHICLE_TYPE',
  displayOrder: null,
};

const TYPES = [CARS, BIKES, HELICOPTERS, MICROMOBILITY, JETS, BOATS];

function product(
  id: number,
  name: string,
  price: number,
  categories: Category[],
  status: ProductStatus = 'ACTIVE',
): Product {
  return {
    id,
    name,
    description: null,
    price,
    longDescription: null,
    images: [],
    specs: [],
    status,
    stockQuantity: null,
    categories,
    averageRating: null,
    reviewCount: 0,
    createdAt: '',
    updatedAt: '',
  };
}

// os 14 produtos do seed do backend (V4 e V6)
const SEED: Product[] = [
  product(1, 'Ace Voltage R', 15_000_000, [CARS, ELECTRIC]),
  product(2, 'Ace Silverline E', 1_400_000, [CARS, ELECTRIC]),
  product(3, 'Ace Stormbreaker', 5_500_000, [CARS, HYBRID]),
  product(4, 'Ace Monarch V16', 25_000_000, [CARS, HYBRID], 'OUT_OF_STOCK'),
  product(5, 'Ace Apex RS', 2_300_000, [CARS, COMBUSTION]),
  product(6, 'Ace Heritage V12', 4_200_000, [CARS, COMBUSTION], 'INACTIVE'),
  product(7, 'Ace Whirlwind H6', 22_000_000, [HELICOPTERS, COMBUSTION]),
  product(8, 'Ace Zipline S', 30_000, [MICROMOBILITY, ELECTRIC]),
  product(9, 'Ace Razor V4', 230_000, [BIKES, COMBUSTION]),
  product(10, 'Ace Altitude 300', 60_000_000, [JETS, COMBUSTION]),
  product(11, 'Ace Wavecrest E8', 2_200_000, [BOATS, ELECTRIC]),
  product(12, 'Ace Oceanic 80', 45_000_000, [BOATS, COMBUSTION]),
  product(13, 'Ace Altitude 600', 95_000_000, [JETS, COMBUSTION]),
  product(14, 'Ace Razor E', 180_000, [BIKES, ELECTRIC]),
];

describe('buildCorridor', () => {
  it('orders the sections by their cheapest vehicle when there is no display order', () => {
    const { sections } = buildCorridor(SEED, TYPES);

    expect(sections.map((section) => section.type.name)).toEqual([
      'Micromobilidade',
      'Motos',
      'Carros',
      'Embarcações',
      'Helicópteros',
      'Jatos executivos',
    ]);
  });

  it('leaves out inactive products and keeps out-of-stock ones', () => {
    const { items } = buildCorridor(SEED, TYPES);
    const names = items.map((item) => item.name);

    expect(items).toHaveLength(13);
    expect(names).not.toContain('Ace Heritage V12');
    expect(names).toContain('Ace Monarch V16');
  });

  it('starts at the most expensive vehicle', () => {
    const { items, startIndex } = buildCorridor(SEED, TYPES);

    expect(items[startIndex].name).toBe('Ace Altitude 600');
  });

  it('sorts each section by price, ascending', () => {
    const { items, sections } = buildCorridor(SEED, TYPES);
    const cars = sections.find((section) => section.type.name === 'Carros')!;

    expect(items.slice(cars.startIndex, cars.startIndex + 5).map((item) => item.name)).toEqual([
      'Ace Silverline E',
      'Ace Apex RS',
      'Ace Stormbreaker',
      'Ace Voltage R',
      'Ace Monarch V16',
    ]);
  });

  it('points each section start at its first vehicle', () => {
    const { items, sections } = buildCorridor(SEED, TYPES);

    expect(sections.map((section) => section.startIndex)).toEqual([0, 1, 3, 8, 10, 11]);
    expect(items[1].name).toBe('Ace Razor E');
  });

  it('uses the display order when the categories have one', () => {
    const ordered = [
      { ...JETS, displayOrder: 1 },
      { ...CARS, displayOrder: 2 },
      { ...BIKES, displayOrder: 3 },
    ];

    const { sections } = buildCorridor(SEED, ordered);

    expect(sections.map((section) => section.type.name)).toEqual([
      'Jatos executivos',
      'Carros',
      'Motos',
    ]);
  });

  it('puts vehicles of an unknown type at the end, outside the sections', () => {
    const stray = product(99, 'Ace Stray', 1_000, [ELECTRIC]);

    const { items, sections } = buildCorridor([stray, ...SEED], TYPES);

    expect(items.at(-1)?.name).toBe('Ace Stray');
    expect(sections).toHaveLength(6);
  });

  it('returns an empty corridor when there is nothing to show', () => {
    expect(buildCorridor([], TYPES)).toEqual({ items: [], sections: [], startIndex: 0 });
  });
});
