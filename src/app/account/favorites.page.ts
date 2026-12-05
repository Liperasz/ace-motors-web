import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MAX_PAGE_SIZE } from '../core/api/fetch-all-pages';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { StageComponent } from '../shared/stage/stage.component';
import { Favorite } from './account.models';
import { FavoriteService } from './favorite.service';
import { RevealDirective } from '../shared/motion/reveal.directive';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';

const PAGE_SIZE = 12;

@Component({
  selector: 'am-favorites-page',
  imports: [CurrencyPipe, RouterLink, StageComponent, PageHeadingComponent, RevealDirective],
  templateUrl: './favorites.page.html',
  styleUrl: './favorites.page.scss',
})
export class FavoritesPage implements OnInit {
  private readonly favoriteService = inject(FavoriteService);
  private readonly errorHandler = inject(ErrorHandlerService);

  protected readonly favorites = signal<Favorite[]>([]);
  protected readonly loaded = signal(false);
  protected readonly removing = signal(false);
  protected readonly hasMore = signal(false);
  protected readonly loading = signal(false);

  private nextPage = 0;

  ngOnInit(): void {
    this.loadMore();
  }

  protected loadMore(): void {
    if (this.loading()) {
      return;
    }

    this.loading.set(true);

    this.favoriteService.list(this.nextPage, PAGE_SIZE).subscribe({
      next: (page) => {
        this.favorites.update((current) => [...current, ...page.content]);
        this.hasMore.set(page.page.number + 1 < page.page.totalPages);
        this.nextPage++;
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: (error) => {
        this.loaded.set(true);
        this.loading.set(false);
        this.errorHandler.handle(error);
      },
    });
  }

  protected async remove(favorite: Favorite): Promise<void> {
    if (this.removing()) {
      return;
    }

    this.removing.set(true);

    try {
      await firstValueFrom(this.favoriteService.remove(favorite.id));
      this.favorites.update((favorites) => favorites.filter((entry) => entry.id !== favorite.id));
      this.refillAfterRemoval();
    } catch (error) {
      this.errorHandler.handle(error);
    } finally {
      this.removing.set(false);
    }
  }

  /**
   * Remover desloca os itens seguintes uma posição: sem refazer a busca, a próxima página
   * pularia um favorito. Refaz as páginas já mostradas numa só, mantendo o alinhamento.
   */
  private refillAfterRemoval(): void {
    if (!this.hasMore()) {
      return;
    }

    const size = Math.min(PAGE_SIZE * this.nextPage, MAX_PAGE_SIZE);

    // trava o "Carregar mais" até a recarga voltar, senão a mesma página entraria duas vezes
    this.loading.set(true);

    this.favoriteService.list(0, size).subscribe({
      next: (page) => {
        this.favorites.set(page.content);
        this.hasMore.set(page.page.number + 1 < page.page.totalPages);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.errorHandler.handle(error);
      },
    });
  }
}
