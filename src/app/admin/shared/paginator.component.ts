import { Component, computed, input, output } from '@angular/core';
import { Page } from '../../core/api/api.models';

/** Navegação entre páginas das listagens; some quando há uma página só. */
@Component({
  selector: 'am-paginator',
  template: `
    @if (page().totalPages > 1) {
      <nav class="paginator" aria-label="Paginação">
        <p class="paginator__info">
          Página {{ page().number + 1 }} de {{ page().totalPages }} ·
          {{ page().totalElements }} resultados
        </p>

        <div class="paginator__actions">
          <button
            class="button button--ghost"
            type="button"
            [disabled]="isFirst()"
            (click)="pageChange.emit(page().number - 1)"
          >
            Anterior
          </button>
          <button
            class="button button--ghost"
            type="button"
            [disabled]="isLast()"
            (click)="pageChange.emit(page().number + 1)"
          >
            Próxima
          </button>
        </div>
      </nav>
    }
  `,
  styles: `
    .paginator {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-s);
      align-items: center;
      justify-content: space-between;
      margin-top: var(--space-s);
    }

    .paginator__info {
      margin: 0;
      color: var(--paper-muted);
      font-size: var(--step--1);
    }

    .paginator__actions {
      display: flex;
      gap: var(--space-2xs);
    }
  `,
})
export class PaginatorComponent {
  readonly page = input.required<Page<unknown>['page']>();
  readonly pageChange = output<number>();

  protected readonly isFirst = computed(() => this.page().number <= 0);
  protected readonly isLast = computed(() => this.page().number + 1 >= this.page().totalPages);
}
