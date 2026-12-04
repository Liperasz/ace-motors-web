import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { StageComponent } from '../shared/stage/stage.component';
import { Favorite } from './account.models';
import { FavoriteService } from './favorite.service';
import { RevealDirective } from '../shared/motion/reveal.directive';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';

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

  ngOnInit(): void {
    this.favoriteService.list().subscribe({
      next: (favorites) => {
        this.favorites.set(favorites);
        this.loaded.set(true);
      },
      error: (error) => {
        this.loaded.set(true);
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
    } catch (error) {
      this.errorHandler.handle(error);
    } finally {
      this.removing.set(false);
    }
  }
}
