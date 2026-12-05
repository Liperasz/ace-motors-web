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
}
