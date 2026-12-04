import { registerLocaleData } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { Page } from '../core/api/api.models';
import { Category, ProductSummary } from './catalog.models';
import { CatalogPage } from './catalog.page';
import { CategoryService } from './category.service';
import { ProductService } from './product.service';

function summary(id: number, overrides: Partial<ProductSummary> = {}): ProductSummary {
  return {
    id,
    name: `Ace Model ${id}`,
    price: 25_000_000,
    coverImageUrl: null,
    status: 'ACTIVE',
    averageRating: null,
    reviewCount: 0,
    ...overrides,
  };
}

function page(
  content: ProductSummary[],
  number = 0,
  totalPages = 1,
  totalElements = content.length,
): Page<ProductSummary> {
  return { content, page: { size: 12, number, totalPages, totalElements } };
}

registerLocaleData(localePt);

const TYPES: Category[] = [
  { id: 1, name: 'Carros', description: null, group: 'VEHICLE_TYPE', displayOrder: 1 },
];
const TECHNOLOGIES: Category[] = [
  { id: 4, name: 'Híbrido', description: null, group: 'TECHNOLOGY', displayOrder: 1 },
];

describe('CatalogPage', () => {
  let search: ReturnType<typeof vi.fn>;
  let harness: RouterTestingHarness;
  let element: HTMLElement;

  beforeEach(() => {
    search = vi.fn().mockReturnValue(of(page([summary(1)])));

    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        provideRouter([{ path: 'colecao', component: CatalogPage }]),
        { provide: ProductService, useValue: { search } },
        {
          provide: CategoryService,
          useValue: { groups: () => of({ types: TYPES, technologies: TECHNOLOGIES }) },
        },
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function open(url = '/colecao'): Promise<void> {
    harness = await RouterTestingHarness.create(url);
    element = harness.routeNativeElement as HTMLElement;
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  async function settle(): Promise<void> {
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  function buttonWithText(text: string): HTMLButtonElement {
    const buttons = Array.from(element.querySelectorAll('button'));

    return buttons.find((button) => button.textContent?.includes(text)) as HTMLButtonElement;
  }

  it('reads the query params into the search filter', async () => {
    await open('/colecao?nome=V16&tipo=1&tecnologia=4&min=1000000&max=30000000');

    expect(search).toHaveBeenCalledWith(
      { name: 'V16', typeId: 1, technologyId: 4, minPrice: 1000000, maxPrice: 30000000 },
      0,
    );
  });

  it('shows the count, the tile name without the brand prefix and the formatted price', async () => {
    search.mockReturnValue(of(page([summary(7)], 0, 1, 14)));

    await open();

    const tile = element.querySelector('a[href="/colecao/7"]') as HTMLElement;

    expect(element.textContent).toContain('14 veículos');
    expect(tile.textContent).toContain('Model 7');
    expect(tile.textContent).not.toContain('Ace Model');
    expect(tile.textContent).toMatch(/R\$\s25\.000\.000/);
  });

  it('shows the type and technology line only when the item carries categories', async () => {
    const withCategories = { ...summary(1), categories: [TYPES[0], TECHNOLOGIES[0]] };
    search.mockReturnValue(of(page([withCategories, summary(2)])));

    await open();

    expect(element.querySelector('a[href="/colecao/1"]')!.textContent).toContain('Carros');
    expect(element.querySelector('a[href="/colecao/1"]')!.textContent).toContain('Híbrido');
    expect(element.querySelectorAll('.tile__subtitle').length).toBe(1);
  });

  it('updates the name query param after a 300 ms debounce', async () => {
    await open();

    const input = element.querySelector('input[type="search"]') as HTMLInputElement;

    vi.useFakeTimers();
    input.value = 'V16';
    input.dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(299);

    expect(TestBed.inject(Router).url).toBe('/colecao');

    vi.advanceTimersByTime(1);
    vi.useRealTimers();
    await settle();

    expect(TestBed.inject(Router).url).toBe('/colecao?nome=V16');
    expect(search).toHaveBeenLastCalledWith({ name: 'V16' }, 0);
  });

  it('requests the next page and appends it when loading more', async () => {
    search.mockImplementation((_filter, pageNumber: number) =>
      of(pageNumber === 0 ? page([summary(1)], 0, 2, 2) : page([summary(2)], 1, 2, 2)),
    );

    await open();
    buttonWithText('Carregar mais').click();
    await settle();

    expect(search).toHaveBeenLastCalledWith({}, 1);
    expect(element.querySelectorAll('a[href^="/colecao/"]').length).toBe(2);
    expect(buttonWithText('Carregar mais')).toBeUndefined();
  });

  it('marks an out of stock product as sold out', async () => {
    search.mockReturnValue(of(page([summary(1, { status: 'OUT_OF_STOCK' }), summary(2)])));

    await open();

    expect(element.querySelectorAll('.tile__sold-out').length).toBe(1);
    expect(element.textContent).toContain('Esgotado');
  });

  it('offers to clear the filters when nothing matches', async () => {
    search.mockReturnValue(of(page([])));

    await open('/colecao?nome=zzz');

    expect(element.textContent).toContain('Nenhum veículo corresponde a esta busca.');

    buttonWithText('Limpar filtros').click();
    await settle();

    expect(TestBed.inject(Router).url).toBe('/colecao');
  });

  it('shows an error with a retry action when the search fails', async () => {
    search.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })));

    await open();

    expect(element.textContent).toContain('Não foi possível carregar a coleção.');

    buttonWithText('Tentar novamente').click();
    await settle();

    expect(search).toHaveBeenCalledTimes(2);
    expect(element.textContent).not.toContain('Não foi possível carregar a coleção.');
    expect(element.querySelector('a[href="/colecao/1"]')).not.toBeNull();
  });
});
