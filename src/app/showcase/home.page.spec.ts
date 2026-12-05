import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { Category, Product, ProductStatus } from '../catalog/catalog.models';
import { CategoryService } from '../catalog/category.service';
import { ProductService } from '../catalog/product.service';
import { HomePage } from './home.page';

registerLocaleData(localePt);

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
const MICROMOBILITY: Category = {
  id: 7,
  name: 'Micromobilidade',
  description: null,
  group: 'VEHICLE_TYPE',
  displayOrder: null,
};

function product(
  id: number,
  name: string,
  price: number,
  type: Category,
  status: ProductStatus = 'ACTIVE',
): Product {
  return {
    id,
    name,
    description: `Descrição ${id}`,
    price,
    longDescription: null,
    images: [],
    specs: [],
    status,
    stockQuantity: null,
    categories: [type],
    averageRating: null,
    reviewCount: 0,
    createdAt: '',
    updatedAt: '',
  };
}

// ordem do corredor: Zipline S, Razor E, Razor V4, Silverline E, Apex RS, Monarch V16
const PRODUCTS: Product[] = [
  product(4, 'Ace Monarch V16', 25_000_000, CARS, 'OUT_OF_STOCK'),
  product(2, 'Ace Silverline E', 1_400_000, CARS),
  product(5, 'Ace Apex RS', 2_300_000, CARS),
  product(8, 'Ace Zipline S', 30_000, MICROMOBILITY),
  product(9, 'Ace Razor V4', 230_000, BIKES),
  product(14, 'Ace Razor E', 180_000, BIKES),
  product(6, 'Ace Heritage V12', 4_200_000, CARS, 'INACTIVE'),
];

describe('HomePage', () => {
  let showcase: ReturnType<typeof vi.fn>;
  let element: HTMLElement;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    showcase = vi
      .fn()
      .mockImplementation((typeId: number) =>
        of(PRODUCTS.filter((item) => item.categories.some((category) => category.id === typeId))),
      );

    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        provideRouter([{ path: '', component: HomePage }]),
        { provide: ProductService, useValue: { showcase } },
        {
          provide: CategoryService,
          useValue: {
            groups: () => of({ types: [CARS, BIKES, MICROMOBILITY], technologies: [] }),
          },
        },
      ],
    });
  });

  async function open(): Promise<void> {
    harness = await RouterTestingHarness.create('/');
    element = harness.routeNativeElement as HTMLElement;
    await settle();
  }

  async function settle(): Promise<void> {
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  function counter(): string {
    return element.querySelector('.corridor__counter')!.textContent!.trim();
  }

  function railButton(name: string): HTMLButtonElement {
    const buttons = Array.from(element.querySelectorAll<HTMLButtonElement>('.rail button'));

    return buttons.find((button) => button.textContent!.trim() === name)!;
  }

  it('opens at the most expensive vehicle', async () => {
    await open();

    expect(element.querySelector('h1')!.textContent).toContain('Monarch V16');
    expect(counter()).toBe('6 / 6');
  });

  it('shows the price and a link to the vehicle page', async () => {
    await open();

    const link = element.querySelector<HTMLAnchorElement>('a.hero__cta')!;

    expect(link.textContent).toContain('Conhecer o Monarch V16');
    expect(link.getAttribute('href')).toBe('/colecao/4');
    expect(element.querySelector('.gold-text')!.textContent).toContain('25.000.000');
  });

  it('moves one vehicle with the arrow keys', async () => {
    await open();

    const corridor = element.querySelector<HTMLElement>('[role="region"]')!;

    corridor.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    await settle();

    expect(counter()).toBe('5 / 6');

    corridor.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await settle();

    expect(counter()).toBe('6 / 6');
  });

  it('jumps to the first and the last vehicle with Home and End', async () => {
    await open();

    const corridor = element.querySelector<HTMLElement>('[role="region"]')!;

    corridor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    await settle();

    expect(counter()).toBe('1 / 6');

    corridor.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    await settle();

    expect(counter()).toBe('6 / 6');
  });

  it('does not go past the ends of the corridor', async () => {
    await open();

    const corridor = element.querySelector<HTMLElement>('[role="region"]')!;

    corridor.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await settle();

    expect(counter()).toBe('6 / 6');
  });

  it('jumps to the start of a section when its rail item is clicked', async () => {
    await open();

    railButton('Motos').click();
    await settle();

    expect(counter()).toBe('2 / 6');
    expect(element.querySelector('h1')!.textContent).toContain('Razor E');
  });

  it('marks the section of the current vehicle as active in the rail', async () => {
    await open();

    expect(railButton('Carros').getAttribute('aria-current')).toBe('true');
    expect(railButton('Motos').hasAttribute('aria-current')).toBe(false);

    railButton('Motos').click();
    await settle();

    expect(railButton('Motos').getAttribute('aria-current')).toBe('true');
    expect(railButton('Carros').hasAttribute('aria-current')).toBe(false);
  });

  it('shows the error state and loads again on retry', async () => {
    showcase.mockReturnValueOnce(throwError(() => new Error('offline')));

    await open();

    expect(element.textContent).toContain('Não foi possível abrir a coleção agora.');

    const retry = Array.from(element.querySelectorAll('button')).find(
      (button) => button.textContent!.trim() === 'Tentar novamente',
    )!;

    retry.click();
    await settle();

    // 3 tipos na primeira tentativa (1 falha) + 3 na segunda
    expect(showcase).toHaveBeenCalledTimes(6);
    expect(element.querySelector('h1')).not.toBeNull();
  });

  it('requests one bounded page per vehicle type', async () => {
    await open();

    expect(showcase.mock.calls.map(([typeId]) => typeId).sort()).toEqual(
      [CARS.id, BIKES.id, MICROMOBILITY.id].sort(),
    );
  });
});
