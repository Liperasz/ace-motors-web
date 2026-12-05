import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, contentChildren, input, output } from '@angular/core';
import { CellDirective } from './cell.directive';

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => string;
  align?: 'start' | 'end';
  width?: string;
}

/** Tabela das listagens do painel; use `<ng-template amCell="chave">` para células ricas. */
@Component({
  selector: 'am-data-table',
  imports: [NgTemplateOutlet],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss',
})
export class DataTableComponent<T> {
  readonly columns = input.required<Column<T>[]>();
  readonly rows = input.required<T[]>();
  readonly loading = input(false);
  readonly emptyText = input('Nada por aqui.');
  /** Linhas clicáveis (e focáveis) só quando o chamador pede; o `output` não expõe se há ouvinte. */
  readonly clickable = input(false);
  readonly rowClick = output<T>();

  private readonly cells = contentChildren(CellDirective);

  protected readonly templates = computed(
    () => new Map(this.cells().map((cell) => [cell.key(), cell.template])),
  );

  protected onClick(event: Event, row: T): void {
    // cliques em botões e links dentro da célula pertencem a eles, não à linha
    const interactive = (event.target as HTMLElement).closest('button, a, input, select, textarea');

    if (!this.clickable() || interactive) {
      return;
    }

    this.rowClick.emit(row);
  }

  protected onEnter(event: Event, row: T): void {
    // o Enter só abre a linha quando ela mesma tem o foco
    if (!this.clickable() || event.target !== event.currentTarget) {
      return;
    }

    this.rowClick.emit(row);
  }
}
