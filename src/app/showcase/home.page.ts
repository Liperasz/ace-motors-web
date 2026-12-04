import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { CategoryService } from '../catalog/category.service';
import { ProductService } from '../catalog/product.service';
import { CategoryRailComponent } from './category-rail.component';
import { Corridor, buildCorridor } from './corridor';
import { CorridorComponent } from './corridor.component';

type LoadStatus = 'loading' | 'ready' | 'failed';

@Component({
  selector: 'am-home-page',
  imports: [CorridorComponent, CategoryRailComponent],
  template: `
    @switch (status()) {
      @case ('ready') {
        @if (corridor().items.length > 0) {
          <am-corridor
            [items]="corridor().items"
            [(index)]="index"
            [introIndex]="corridor().startIndex"
          />

          <am-category-rail
            [sections]="corridor().sections"
            [activeIndex]="activeSection()"
            (select)="index.set($event)"
          />
        } @else {
          <p class="home__message">Nenhum veículo disponível no momento.</p>
        }
      }

      @case ('failed') {
        <section class="home__message">
          <p>Não foi possível abrir a coleção agora.</p>
          <button class="home__action" type="button" (click)="load()">Tentar novamente</button>
        </section>
      }

      @default {
        <p class="home__message" role="status">Abrindo a coleção...</p>
      }
    }
  `,
  styles: `
    :host {
      display: block;
    }

    .home__message {
      padding: 6rem 1rem;
      text-align: center;
      opacity: 0.7;
    }

    .home__action {
      margin-top: 1rem;
      padding: 11px 24px;
      border: 1px solid var(--gold-line);
      background: none;
      color: inherit;
      font: inherit;
      font-size: 13px;
      letter-spacing: 0.04em;
      cursor: pointer;
    }
  `,
})
export class HomePage {
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly status = signal<LoadStatus>('loading');
  protected readonly corridor = signal<Corridor>({ items: [], sections: [], startIndex: 0 });
  protected readonly index = signal(0);

  // a seção ativa é a última que já começou até o veículo atual
  protected readonly activeSection = computed(() => {
    const current = this.index();
    const started = this.corridor().sections.filter((section) => section.startIndex <= current);

    return Math.max(started.length - 1, 0);
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.status.set('loading');

    forkJoin([this.productService.all(), this.categoryService.groups()])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ([products, groups]) => {
          const corridor = buildCorridor(products, groups.types);

          this.corridor.set(corridor);
          this.index.set(corridor.startIndex);
          this.status.set('ready');
        },
        error: () => this.status.set('failed'),
      });
  }
}
