import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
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

describe('FavoritesPage', () => {
  const favoriteService = { list: vi.fn(), remove: vi.fn() };
  let element: HTMLElement;

  beforeEach(() => {
    vi.resetAllMocks();
    favoriteService.list.mockReturnValue(of([FAVORITE]));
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
    favoriteService.list.mockReturnValue(of([]));
    await render();

    expect(element.textContent).toContain('Você ainda não guardou nenhum veículo.');
  });
});
