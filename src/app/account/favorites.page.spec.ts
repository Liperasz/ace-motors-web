import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { Page } from '../core/api/api.models';
import { Favorite } from './account.models';
import { FavoriteService } from './favorite.service';
import { FavoritesPage } from './favorites.page';

registerLocaleData(localePt);

const FAVORITE: Favorite = {
  id: 2,
  createdAt: '2026-01-01T00:00:00Z',
  product: {
    id: 9,
    name: 'Ace GT',
    price: 250_000,
    coverImageUrl: null,
    status: 'ACTIVE',
    averageRating: null,
    reviewCount: 0,
  },
};

function pageOf(content: Favorite[], number = 0, totalPages = 1): Page<Favorite> {
  return { content, page: { size: 12, number, totalElements: content.length, totalPages } };
}

describe('FavoritesPage', () => {
  const favoriteService = { list: vi.fn(), remove: vi.fn() };
  let element: HTMLElement;

  beforeEach(() => {
    vi.resetAllMocks();
    favoriteService.list.mockReturnValue(of(pageOf([FAVORITE])));
    favoriteService.remove.mockReturnValue(of(undefined));

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        { provide: FavoriteService, useValue: favoriteService },
      ],
    });
  });

  async function render(): Promise<void> {
    const fixture = TestBed.createComponent(FavoritesPage);

    fixture.detectChanges();
    await fixture.whenStable();
    element = fixture.nativeElement;
  }

  it('shows a tile linking to the vehicle', async () => {
    await render();

    const link = element.querySelector('[data-favorite] a') as HTMLAnchorElement;

    expect(link.getAttribute('href')).toBe('/colecao/9');
    expect(link.textContent).toContain('Ace GT');
    expect(link.textContent).toMatch(/R\$\s250\.000/);
  });

  it('removes a favorite', async () => {
    await render();

    (element.querySelector('[data-remove]') as HTMLButtonElement).click();
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();

    expect(favoriteService.remove).toHaveBeenCalledWith(2);
    expect(element.querySelector('[data-favorite]')).toBeNull();
    expect(element.textContent).toContain('Você ainda não guardou nenhum veículo.');
  });

  it('shows the empty state', async () => {
    favoriteService.list.mockReturnValue(of(pageOf([])));
    await render();

    expect(element.textContent).toContain('Você ainda não guardou nenhum veículo.');
  });

  it('loads the next page on "Carregar mais"', async () => {
    const second = { ...FAVORITE, id: 3, product: { ...FAVORITE.product, id: 10, name: 'Ace RS' } };
    favoriteService.list
      .mockReturnValueOnce(of(pageOf([FAVORITE], 0, 2)))
      .mockReturnValueOnce(of(pageOf([second], 1, 2)));
    await render();

    (element.querySelector('[data-more]') as HTMLButtonElement).click();
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();

    expect(favoriteService.list).toHaveBeenLastCalledWith(1, 12);
    expect(element.querySelectorAll('[data-favorite]').length).toBe(2);
    expect(element.querySelector('[data-more]')).toBeNull();
  });

  it('refetches the shown pages after a removal when there are more', async () => {
    favoriteService.list.mockReturnValue(of(pageOf([FAVORITE], 0, 2)));
    await render();

    (element.querySelector('[data-remove]') as HTMLButtonElement).click();
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();

    expect(favoriteService.list).toHaveBeenLastCalledWith(0, 12);
  });

  it('locks "Carregar mais" until the refetch after a removal comes back', async () => {
    const second = { ...FAVORITE, id: 3, product: { ...FAVORITE.product, id: 10, name: 'Ace RS' } };
    const refetch = new Subject<Page<Favorite>>();
    favoriteService.list
      .mockReturnValueOnce(of(pageOf([FAVORITE, second], 0, 2)))
      .mockReturnValueOnce(refetch);
    await render();

    (element.querySelector('[data-remove]') as HTMLButtonElement).click();
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();

    expect((element.querySelector('[data-more]') as HTMLButtonElement).disabled).toBe(true);

    refetch.next(pageOf([second], 0, 2));
    TestBed.tick();

    expect((element.querySelector('[data-more]') as HTMLButtonElement).disabled).toBe(false);
  });

  it('locks removal while a page is loading', async () => {
    const next = new Subject<Page<Favorite>>();
    favoriteService.list
      .mockReturnValueOnce(of(pageOf([FAVORITE], 0, 2)))
      .mockReturnValueOnce(next);
    await render();

    (element.querySelector('[data-more]') as HTMLButtonElement).click();
    TestBed.tick();

    expect((element.querySelector('[data-remove]') as HTMLButtonElement).disabled).toBe(true);
  });
});
