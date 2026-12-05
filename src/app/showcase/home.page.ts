import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { Product } from '../catalog/catalog.models';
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
            class="home__corridor"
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
          <section class="home__message">
            <p class="home__line">Nenhum veículo disponível no momento.</p>
          </section>
        }
      }

      @case ('failed') {
        <section class="home__message">
          <p class="home__line">Não foi possível abrir a coleção agora.</p>
          <button class="button button--ghost" type="button" (click)="load()">
            Tentar novamente
          </button>
        </section>
      }

      @default {
        <section class="home__message" role="status">
          <p class="home__waiting">Abrindo a coleção...</p>
        </section>
      }
    }
  `,
  styles: `
    // a home inteira cabe numa tela: palco, legenda e trilho, com o rodapé logo abaixo
    :host {
      display: flex;
      flex-direction: column;
      min-height: calc(100svh - var(--header-height));
    }

    .home__corridor {
      flex: 1;
    }

    // estados de espera e de erro ficam sob a mesma luz do palco
    .home__message {
      display: flex;
      flex: 1;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: var(--space-l);
      padding: var(--space-2xl) var(--gutter);
      text-align: center;
      background:
        linear-gradient(to bottom, var(--beam), transparent 70%) 50% 0 / 22rem 100% no-repeat,
        radial-gradient(40% 50% at 50% 0%, rgb(10 25 48 / 0.8), transparent 75%);
    }

    .home__line {
      margin: 0;
      font-family: var(--font-display);
      font-size: var(--step-3);
    }

    .home__waiting {
      margin: 0;
      color: var(--paper-muted);
      letter-spacing: 0.04em;
    }

    // na abertura, o trilho chega por último
    am-corridor.corridor-host--intro + am-category-rail {
      animation: rail-arrive 1.2s var(--ease-out) 2300ms both;
    }

    @keyframes rail-arrive {
      from {
        opacity: 0;
        transform: translateY(100%);
      }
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

    // uma página limitada por tipo, em paralelo: a vitrine não baixa o catálogo inteiro
    this.categoryService
      .groups()
      .pipe(
        switchMap((groups) =>
          (groups.types.length > 0
            ? forkJoin(groups.types.map((type) => this.productService.showcase(type.id)))
            : of([] as Product[][])
          ).pipe(map((pages) => ({ types: groups.types, products: pages.flat() }))),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ products, types }) => {
          const corridor = buildCorridor(products, types);

          this.corridor.set(corridor);
          this.index.set(corridor.startIndex);
          this.status.set('ready');
        },
        error: () => this.status.set('failed'),
      });
  }
}
